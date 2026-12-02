// src/modules/project/nspd/nspd.search.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { NSPDClientService } from './nspd.client.service';
import {
  NspdFeature,
  NSPDSearchResponse,
  LayerNode,
  ThemeId,
  GeoJSONGeometry,
} from './nspd.types';
import {
  UnknownLayerError,
  AmbiguousSearchError,
  TooBigContourError,
  NotFoundError,
} from './nspd.errors';

export { UnknownLayerError, AmbiguousSearchError, TooBigContourError };

const TILE_SIZE_DEG = 0.1;
const MAX_CONTOUR_AREA_SQ_DEG = 1.0;

/**
 * WMS GetFeatureInfo. Проверено на портале nspd.gov.ru — обязательны:
 * - FORMAT=image/png
 * - STYLES=
 * - без EXCEPTIONS (ломает запрос — 1201)
 * - CRS=EPSG:3857
 * - BBOX в метрах (~38×38 м, halfSize=19), I/J — пиксели в этом BBOX
 */
const WMS_GETFEATUREINFO_PARAMS = {
  REQUEST: 'GetFeatureInfo' as const,
  SERVICE: 'WMS' as const,
  VERSION: '1.3.0' as const,
  FORMAT: 'image/png' as const,
  STYLES: '' as const,
  INFO_FORMAT: 'application/json' as const,
  FEATURE_COUNT: 10,
  CRS: 'EPSG:3857' as const,
  TRANSPARENT: true as const,
};

/**
 * WGS84 (lat, lon) → EPSG:3857 (x, y) в метрах.
 */
function toMercator(lat: number, lon: number): [number, number] {
  const R = 6378137;
  const x = (lon * Math.PI * R) / 180;
  const y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) * R;
  return [x, y];
}

/**
 * Рекурсивно конвертирует массивы координат [lon, lat] → [x, y] в EPSG:3857.
 * Работает на любую глубину: Point, LineString, Polygon, MultiPolygon.
 */
function coordsToMercator(coords: unknown): unknown {
  if (!Array.isArray(coords)) return coords;
  if (
    coords.length === 2 &&
    typeof coords[0] === 'number' &&
    typeof coords[1] === 'number'
  ) {
    return toMercator(coords[1], coords[0]);
  }
  return coords.map(coordsToMercator);
}

/**
 * Рекурсивно обходит координаты и вычисляет их WGS84 bbox.
 * Работает с любой глубиной вложенности (Polygon / MultiPolygon).
 */
function getBbox(coordinates: unknown): {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
} {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const visit = (c: unknown) => {
    if (!Array.isArray(c)) return;
    if (
      c.length === 2 &&
      typeof c[0] === 'number' &&
      typeof c[1] === 'number'
    ) {
      const [lng, lat] = c as [number, number];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      return;
    }
    for (const inner of c) visit(inner);
  };
  visit(coordinates);

  return { minLng, minLat, maxLng, maxLat };
}

function estimateAreaSqDeg(coordinates: unknown): number {
  const b = getBbox(coordinates);
  return (b.maxLng - b.minLng) * (b.maxLat - b.minLat);
}

function tilePolygon(
  coordinates: unknown,
): { minLng: number; minLat: number; maxLng: number; maxLat: number }[] {
  const { minLng, minLat, maxLng, maxLat } = getBbox(coordinates);
  const tiles: { minLng: number; minLat: number; maxLng: number; maxLat: number }[] = [];
  for (let lng = minLng; lng < maxLng; lng += TILE_SIZE_DEG) {
    for (let lat = minLat; lat < maxLat; lat += TILE_SIZE_DEG) {
      tiles.push({
        minLng: lng,
        minLat: lat,
        maxLng: lng + TILE_SIZE_DEG,
        maxLat: lat + TILE_SIZE_DEG,
      });
    }
  }
  return tiles;
}

/**
 * Формирует тело POST /geoportal/v1/intersects в актуальном формате NSPD.
 *
 * Формат проверен на портале nspd.gov.ru/map:
 *   {
 *     "geom": {
 *       "type": "FeatureCollection",
 *       "features": [{
 *         "type": "Feature",
 *         "geometry": {
 *           "crs": { "type": "name", "properties": { "name": "EPSG:3857" } },
 *           "type": "Polygon",
 *           "coordinates": [[[x_meters, y_meters], …]]
 *         },
 *         "properties": {}
 *       }]
 *     },
 *     "categories": [{ "id": 36368 }]   // categoryId, НЕ layerId
 *   }
 *
 * typeIntersect=fullObject идёт query-параметром.
 */
function buildIntersectsBody(
  layerNodes: LayerNode[],
  geometry: { type: string; coordinates: unknown },
) {
  const geoType =
    geometry.type === 'MultiPolygon' ? 'MultiPolygon' : 'Polygon';
  const mercatorCoords = coordsToMercator(geometry.coordinates);

  return {
    categories: layerNodes.map((n) => ({ id: n.categoryId })),
    geom: {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          geometry: {
            crs: {
              type: 'name' as const,
              properties: { name: 'EPSG:3857' },
            },
            type: geoType,
            coordinates: mercatorCoords,
          },
          properties: {},
        },
      ],
    },
  };
}

@Injectable()
export class NSPDSearchService {
  private readonly logger = new Logger(NSPDSearchService.name);
  private readonly client: NSPDClientService;

  constructor(nspdClient: NSPDClientService) {
    this.client = nspdClient;
  }

  // ==================== Text Search ====================

  async search(
    query: string,
    themeId: ThemeId = ThemeId.REAL_ESTATE_OBJECTS,
  ): Promise<NspdFeature[]> {
    const params = {
      query,
      thematicSearchId: themeId,
    };

    try {
      const response = await this.client.get<NSPDSearchResponse>(
        '/geoportal/v2/search/geoportal',
        params,
      );
      return this.extractFeatures(response);
    } catch (error) {
      if (error instanceof NotFoundError) return [];
      throw error;
    }
  }

  async searchInLayer(query: string, layerId: number): Promise<NspdFeature[]> {
    const params = { query, layersId: layerId };
    const response = await this.client.get<NSPDSearchResponse>(
      '/geoportal/v2/search/geoportal',
      params,
    );
    return this.extractFeatures(response);
  }

  async searchInLayers(query: string, layerIds: number[]): Promise<NspdFeature[]> {
    const params = { query, layersId: layerIds.join(',') };
    const response = await this.client.get<NSPDSearchResponse>(
      '/geoportal/v2/search/geoportal',
      params,
    );
    return this.extractFeatures(response);
  }

  async find(
    query: string,
    themeId: ThemeId = ThemeId.REAL_ESTATE_OBJECTS,
  ): Promise<NspdFeature> {
    const results = await this.search(query, themeId);
    if (results.length === 0) return null as unknown as NspdFeature;
    if (results.length > 1) throw new AmbiguousSearchError(query, results.length);
    return results[0];
  }

  async findInLayer(query: string, layerId: number): Promise<NspdFeature> {
    const results = await this.searchInLayer(query, layerId);
    if (results.length === 0) return null as unknown as NspdFeature;
    if (results.length > 1) throw new AmbiguousSearchError(query, results.length);
    return results[0];
  }

  // ==================== Point Search (WMS GetFeatureInfo) ====================

  /**
   * Поиск объектов по точке. NSPD WMS работает в EPSG:3857,
   * BBOX ~38×38 м вокруг точки, I/J — пиксельные координаты точки в BBOX.
   */
  async searchAtPoint(
    lat: number,
    lng: number,
    layerId: number,
    layerName: string,
  ): Promise<NspdFeature[]> {
    const R = 6378137;
    const x = (lng * Math.PI * R) / 180;
    const y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) * R;

    // Как на портале NSPD: BBOX ~38×38 м (halfSize ≈ 19 м).
    const halfSizeM = 19;
    const minX = x - halfSizeM;
    const maxX = x + halfSizeM;
    const minY = y - halfSizeM;
    const maxY = y + halfSizeM;

    const width = 512;
    const height = 512;
    const i = Math.round(((x - minX) / (maxX - minX)) * width);
    const j = Math.round(((maxY - y) / (maxY - minY)) * height);

    const params = {
      ...WMS_GETFEATUREINFO_PARAMS,
      QUERY_LAYERS: String(layerId),
      LAYERS: String(layerId),
      I: i,
      J: j,
      WIDTH: width,
      HEIGHT: height,
      BBOX: `${minX},${minY},${maxX},${maxY}`,
      RANDOM: String(Math.random()),
    };

    const response = await this.client.get<unknown>(
      `/aeggis/v4/${layerId}/wms`,
      params,
    );

    return this.parseWMSResponse(response, layerId, layerName);
  }

  async searchAtCoords(
    lat: number,
    lng: number,
    layerId: number,
    layerName: string,
  ): Promise<NspdFeature[]> {
    return this.searchAtPoint(lat, lng, layerId, layerName);
  }

  // ==================== Contour Search (Polygon) ====================

  async searchInContour(
    geometry: { type: string; coordinates: number[][][][] },
    layerNodes: LayerNode[],
    onlyIntersects: boolean = false,
  ): Promise<NspdFeature[]> {
    const area = estimateAreaSqDeg(geometry.coordinates);
    if (area > MAX_CONTOUR_AREA_SQ_DEG) throw new TooBigContourError(area);

    const body = buildIntersectsBody(layerNodes, geometry);

    this.logger.warn(
      `[contour] POST body=${JSON.stringify(body).slice(0, 1500)}`,
    );

    try {
      const responseBody = await this.client.post<NSPDSearchResponse>(
        '/geoportal/v1/intersects',
        body,
        {
          retryCount: 3,
          params: { typeIntersect: 'fullObject' },
        },
      );

      this.logger.warn(
        `[contour] response=${JSON.stringify(responseBody).slice(0, 1500)}`,
      );

      if (
        responseBody &&
        typeof responseBody === 'object' &&
        'code' in responseBody
      ) {
        const resp = responseBody as unknown as { code?: number };
        if (resp.code === 400104) throw new TooBigContourError(area);
      }

      return this.extractFeatures(responseBody);
    } catch (error) {
      if (error instanceof Error && error.message?.includes('400104')) {
        throw new TooBigContourError(area);
      }
      throw error;
    }
  }

  async searchInContourIter(
    geometry: { type: string; coordinates: number[][][][] },
    layerNodes: LayerNode[],
    onlyIntersects: boolean = false,
  ): Promise<NspdFeature[]> {
    const area = estimateAreaSqDeg(geometry.coordinates);
    if (area <= MAX_CONTOUR_AREA_SQ_DEG) {
      return this.searchInContour(geometry, layerNodes, onlyIntersects);
    }

    const tiles = tilePolygon(geometry.coordinates);
    const allFeatures: NspdFeature[] = [];
    const seenIds = new Set<string>();

    for (const tile of tiles) {
      try {
        const tileGeometry = {
          type: 'Polygon',
          coordinates: [
            [
              [tile.minLng, tile.minLat],
              [tile.maxLng, tile.minLat],
              [tile.maxLng, tile.maxLat],
              [tile.minLng, tile.maxLat],
              [tile.minLng, tile.minLat],
            ],
          ],
        } as unknown as { type: string; coordinates: number[][][][] };

        const features = await this.searchInContour(
          tileGeometry,
          layerNodes,
          onlyIntersects,
        );

        if (!Array.isArray(features)) continue;

        for (const feature of features) {
          const props = feature.properties as {
            options?: { cad_num?: unknown; cadNumber?: unknown };
            cad_num?: unknown;
          };
          const raw =
            props.options?.cad_num ??
            props.options?.cadNumber ??
            props.cad_num;
          const cadNum = typeof raw === 'string' ? raw : null;
          const id = cadNum ?? JSON.stringify(feature.geometry);

          if (!seenIds.has(id)) {
            seenIds.add(id);
            allFeatures.push(feature);
          }
        }
      } catch (error) {
        this.logger.warn(
          `Tile search failed: ${error instanceof Error ? error.message : error}`,
        );
      }
    }

    return allFeatures;
  }

  // ==================== Helpers ====================

  private extractFeatures(response: NSPDSearchResponse): NspdFeature[] {
    if (!response) return [];

    type RawFeature = {
      geometry?: GeoJSONGeometry;
      properties?: Record<string, unknown>;
    };

    let rawFeatures: RawFeature[] = [];

    // Основной формат: { data: { features: [...] } } (как у /search)
    if (response.data?.features) {
      rawFeatures = response.data.features as unknown as RawFeature[];
    } else {
      // Fallback: { type: 'FeatureCollection', features: [...] } (WMS, intersects)
      const asAny = response as unknown as { features?: unknown };
      if (Array.isArray(asAny.features)) {
        rawFeatures = asAny.features as RawFeature[];
      }
    }

    if (rawFeatures.length === 0) {
      this.logger.warn(
        `[extractFeatures] no data.features: ${JSON.stringify(response).slice(0, 300)}`,
      );
      return [];
    }

    return rawFeatures
      .map((feature) => {
        const layerMeta = this.resolveLayerMeta(
          (feature.properties as { category?: number })?.category as number,
        );
        return {
          type: 'Feature',
          geometry: feature.geometry as GeoJSONGeometry,
          properties: feature.properties as NspdFeature['properties'],
          layerMeta,
        } as NspdFeature;
      });
  }

  private parseWMSResponse(
    response: unknown,
    layerId: number,
    layerName: string,
  ): NspdFeature[] {
    if (!response) {
      this.logger.warn(`[at-point] empty response for layer ${layerId}`);
      return [];
    }

    if (typeof response === 'string') {
      if (
        response.includes('ServiceException') ||
        response.trimStart().startsWith('<?xml') ||
        response.trimStart().startsWith('<')
      ) {
        this.logger.warn(
          `[at-point] ServiceException for layer ${layerId}: ${response.slice(0, 500)}`,
        );
      }
      return [];
    }

    let features: unknown[] = [];
    const asAny = response as Record<string, unknown>;

    if (Array.isArray(response)) {
      features = response;
    } else if (Array.isArray(asAny.features)) {
      features = asAny.features as unknown[];
    }

    this.logger.warn(
      `[at-point] layer ${layerId}: features count = ${features.length}`,
    );

    return features.map((feat) => {
      const f = feat as {
        geometry?: GeoJSONGeometry;
        properties?: Record<string, unknown>;
      };
      return {
        type: 'Feature',
        geometry: (f.geometry ?? {
          type: 'Point',
          coordinates: [0, 0],
        }) as GeoJSONGeometry,
        properties: {
          category: layerId,
          categoryName: layerName,
          ...(f.properties ?? {}),
        } as NspdFeature['properties'],
        layerMeta: this.resolveLayerMeta(layerId),
      } as NspdFeature;
    });
  }

  private resolveLayerMeta(_categoryId: number): LayerNode | undefined {
    return undefined;
  }
}