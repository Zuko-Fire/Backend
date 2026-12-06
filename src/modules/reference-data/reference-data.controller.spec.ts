import { Test, TestingModule } from '@nestjs/testing';
import { ReferenceDataController } from './reference-data.controller';
import { ReferenceDataService } from './reference-data.service';

const mockReferenceService = {
  findAllLandCategories: jest.fn(),
  createLandCategory: jest.fn(),
  findAllPermittedUses: jest.fn(),
  createPermittedUse: jest.fn(),
  findAllBoundaryMarkerTypes: jest.fn(),
  createBoundaryMarkerType: jest.fn(),
  findAllPrecisionStandards: jest.fn(),
  getPrecisionStandardByCategory: jest.fn(),
  createPrecisionStandard: jest.fn(),
};

describe('ReferenceDataController', () => {
  let controller: ReferenceDataController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReferenceDataController],
      providers: [
        {
          provide: ReferenceDataService,
          useValue: mockReferenceService,
        },
      ],
    }).compile();

    controller = module.get<ReferenceDataController>(ReferenceDataController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ==================== Land Categories ====================

  describe('getLandCategories', () => {
    it('should return all land categories', async () => {
      const categories = [
        { id: 1, name: 'Земли сельхозназначения' },
        { id: 2, name: 'Земли населённых пунктов' },
      ];
      mockReferenceService.findAllLandCategories.mockResolvedValue(categories);

      const result = await controller.getLandCategories();

      expect(result).toEqual(categories);
      expect(mockReferenceService.findAllLandCategories).toHaveBeenCalled();
    });

    it('should return empty array when no categories', async () => {
      mockReferenceService.findAllLandCategories.mockResolvedValue([]);

      const result = await controller.getLandCategories();

      expect(result).toEqual([]);
    });
  });

  describe('createLandCategory', () => {
    it('should create a land category', async () => {
      const data = {
        name: 'Земли промышленности',
        code: '09000000000',
        description: 'Земли для промышленности',
      };
      const created = { id: 1, ...data, isActive: true };

      mockReferenceService.createLandCategory.mockResolvedValue(created);

      const result = await controller.createLandCategory(data);

      expect(result).toEqual(created);
      expect(mockReferenceService.createLandCategory).toHaveBeenCalledWith(data);
    });

    it('should create without optional fields', async () => {
      const data = { name: 'Simple Category' };
      const created = { id: 1, name: 'Simple Category', isActive: true };

      mockReferenceService.createLandCategory.mockResolvedValue(created);

      const result = await controller.createLandCategory(data);

      expect(result.name).toBe('Simple Category');
    });
  });

  // ==================== Permitted Uses ====================

  describe('getPermittedUses', () => {
    it('should return all permitted uses without filter', async () => {
      const uses = [{ id: 1, name: 'Жилое строительство' }];
      mockReferenceService.findAllPermittedUses.mockResolvedValue(uses);

      const result = await controller.getPermittedUses();

      expect(result).toEqual(uses);
      expect(mockReferenceService.findAllPermittedUses).toHaveBeenCalledWith(
        undefined,
      );
    });

    it('should filter by landCategoryId', async () => {
      const uses = [
        { id: 1, name: 'Коммерция', landCategoryId: 5 },
      ];
      mockReferenceService.findAllPermittedUses.mockResolvedValue(uses);

      const result = await controller.getPermittedUses(5);

      expect(result).toEqual(uses);
      expect(mockReferenceService.findAllPermittedUses).toHaveBeenCalledWith(5);
    });
  });

  describe('createPermittedUse', () => {
    it('should create a permitted use', async () => {
      const data = {
        name: 'Жилое строительство',
        landCategoryId: 1,
        description: 'Строительство жилых домов',
      };
      const created = { id: 1, ...data, isActive: true };

      mockReferenceService.createPermittedUse.mockResolvedValue(created);

      const result = await controller.createPermittedUse(data);

      expect(result.name).toBe('Жилое строительство');
      expect(mockReferenceService.createPermittedUse).toHaveBeenCalledWith(data);
    });

    it('should create without optional fields', async () => {
      const data = { name: 'Простое ВРИ' };
      const created = { id: 1, name: 'Простое ВРИ', isActive: true };

      mockReferenceService.createPermittedUse.mockResolvedValue(created);

      const result = await controller.createPermittedUse(data);

      expect(result.name).toBe('Простое ВРИ');
    });
  });

  // ==================== Marker Types ====================

  describe('getMarkerTypes', () => {
    it('should return all marker types', async () => {
      const types = [{ id: 1, name: 'Бетонный столб' }];
      mockReferenceService.findAllBoundaryMarkerTypes.mockResolvedValue(types);

      const result = await controller.getMarkerTypes();

      expect(result).toEqual(types);
      expect(
        mockReferenceService.findAllBoundaryMarkerTypes,
      ).toHaveBeenCalled();
    });

    it('should return empty array when no types', async () => {
      mockReferenceService.findAllBoundaryMarkerTypes.mockResolvedValue([]);

      const result = await controller.getMarkerTypes();

      expect(result).toEqual([]);
    });
  });

  describe('createMarkerType', () => {
    it('should create a marker type', async () => {
      const data = {
        name: 'Бетонный столб',
        description: 'Стандартный межевой знак',
        materialRequirements: 'Бетон М200',
      };
      const created = { id: 1, ...data, isActive: true };

      mockReferenceService.createBoundaryMarkerType.mockResolvedValue(created);

      const result = await controller.createMarkerType(data);

      expect(result.name).toBe('Бетонный столб');
      expect(mockReferenceService.createBoundaryMarkerType).toHaveBeenCalledWith(
        data,
      );
    });

    it('should create without optional fields', async () => {
      const data = { name: 'Металлический колышек' };
      const created = { id: 1, name: 'Металлический колышек', isActive: true };

      mockReferenceService.createBoundaryMarkerType.mockResolvedValue(created);

      const result = await controller.createMarkerType(data);

      expect(result.name).toBe('Металлический колышек');
    });
  });

  // ==================== Precision Standards ====================

  describe('getPrecisionStandards', () => {
    it('should return all precision standards', async () => {
      const standards = [
        {
          id: 1,
          landCategory: 'Земли сельхозназначения',
          maxAccuracyMt: 2.5,
        },
      ];
      mockReferenceService.findAllPrecisionStandards.mockResolvedValue(standards);

      const result = await controller.getPrecisionStandards();

      expect(result).toEqual(standards);
      expect(mockReferenceService.findAllPrecisionStandards).toHaveBeenCalled();
    });

    it('should return empty array when no standards', async () => {
      mockReferenceService.findAllPrecisionStandards.mockResolvedValue([]);

      const result = await controller.getPrecisionStandards();

      expect(result).toEqual([]);
    });
  });

  describe('getPrecisionStandardByCategory', () => {
    it('should return standard for category', async () => {
      const standard = {
        id: 1,
        landCategory: 'Земли населённых пунктов',
        maxAccuracyMt: 1.0,
      };
      mockReferenceService.getPrecisionStandardByCategory.mockResolvedValue(
        standard,
      );

      const result = await controller.getPrecisionStandardByCategory(
        'Земли населённых пунктов',
      );

      expect(result).toEqual(standard);
      expect(
        mockReferenceService.getPrecisionStandardByCategory,
      ).toHaveBeenCalledWith('Земли населённых пунктов');
    });
  });

  describe('createPrecisionStandard', () => {
    it('should create a precision standard', async () => {
      const data = {
        landCategory: 'Земли сельхозназначения',
        maxAccuracyMt: 2.5,
        allowedAreaDeviation: 0.05,
        allowedPerimeterDeviation: 0.1,
        allowedPointDeviation: 0.25,
        note: 'Согласно пособию',
      };
      const created = { id: 1, ...data, isActive: true };

      mockReferenceService.createPrecisionStandard.mockResolvedValue(created);

      const result = await controller.createPrecisionStandard(data);

      expect(result.landCategory).toBe('Земли сельхозназначения');
      expect(result.maxAccuracyMt).toBe(2.5);
      expect(mockReferenceService.createPrecisionStandard).toHaveBeenCalledWith(
        data,
      );
    });

    it('should create without optional note', async () => {
      const data = {
        landCategory: 'Земли промышленности',
        maxAccuracyMt: 1.0,
        allowedAreaDeviation: 0.02,
        allowedPerimeterDeviation: 0.05,
        allowedPointDeviation: 0.1,
      };
      const created = { id: 1, ...data, isActive: true };

      mockReferenceService.createPrecisionStandard.mockResolvedValue(created);

      const result = await controller.createPrecisionStandard(data);

      expect(result.landCategory).toBe('Земли промышленности');
    });
  });
});
