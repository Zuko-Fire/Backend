import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReferenceDataService } from './reference-data.service';
import { LandCategory } from './entities/land-category.entity';
import { PermittedUse } from './entities/permitted-use.entity';
import { BoundaryMarkerType } from './entities/boundary-marker-type.entity';
import { PrecisionStandard } from './entities/precision-standard.entity';
import { NotFoundException } from '@nestjs/common';

const mockLandCategoryRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

const mockPermittedUseRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

const mockBoundaryMarkerTypeRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

const mockPrecisionStandardRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('ReferenceDataService', () => {
  let service: ReferenceDataService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferenceDataService,
        {
          provide: getRepositoryToken(LandCategory),
          useValue: mockLandCategoryRepo,
        },
        {
          provide: getRepositoryToken(PermittedUse),
          useValue: mockPermittedUseRepo,
        },
        {
          provide: getRepositoryToken(BoundaryMarkerType),
          useValue: mockBoundaryMarkerTypeRepo,
        },
        {
          provide: getRepositoryToken(PrecisionStandard),
          useValue: mockPrecisionStandardRepo,
        },
      ],
    }).compile();

    service = module.get<ReferenceDataService>(ReferenceDataService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ==================== Land Categories ====================

  describe('findAllLandCategories', () => {
    it('should return active land categories sorted by name', async () => {
      const categories = [
        { id: 1, name: 'Земли населённых пунктов', isActive: true },
        { id: 2, name: 'Земли сельхозназначения', isActive: true },
      ];
      mockLandCategoryRepo.find.mockResolvedValue(categories);

      const result = await service.findAllLandCategories();

      expect(result).toEqual(categories);
      expect(mockLandCategoryRepo.find).toHaveBeenCalledWith({
        where: { isActive: true },
        order: { name: 'ASC' },
      });
    });

    it('should return empty array when no categories exist', async () => {
      mockLandCategoryRepo.find.mockResolvedValue([]);

      const result = await service.findAllLandCategories();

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

      mockLandCategoryRepo.findOne.mockResolvedValue(null);
      mockLandCategoryRepo.create.mockReturnValue(created);
      mockLandCategoryRepo.save.mockResolvedValue(created);

      const result = await service.createLandCategory(data);

      expect(result).toEqual(created);
      expect(mockLandCategoryRepo.create).toHaveBeenCalledWith({
        ...data,
        isActive: true,
      });
      expect(mockLandCategoryRepo.save).toHaveBeenCalledWith(created);
    });

    it('should throw when category with same name exists', async () => {
      const data = { name: 'Existing Category' };
      mockLandCategoryRepo.findOne.mockResolvedValue({ id: 1, name: 'Existing Category' });

      await expect(service.createLandCategory(data)).rejects.toThrow(
        'Item already exists',
      );
    });

    it('should create category without optional fields', async () => {
      const data = { name: 'Simple Category' };
      const created = { id: 1, name: 'Simple Category', isActive: true };

      mockLandCategoryRepo.findOne.mockResolvedValue(null);
      mockLandCategoryRepo.create.mockReturnValue(created);
      mockLandCategoryRepo.save.mockResolvedValue(created);

      const result = await service.createLandCategory(data);

      expect(result.name).toBe('Simple Category');
      expect(result.isActive).toBe(true);
    });
  });

  // ==================== Permitted Uses ====================

  describe('findAllPermittedUses', () => {
    it('should return all permitted uses when no filter', async () => {
      const uses = [
        { id: 1, name: 'Жилое строительство', isActive: true },
      ];
      mockPermittedUseRepo.find.mockResolvedValue(uses);

      const result = await service.findAllPermittedUses();

      expect(result).toEqual(uses);
      expect(mockPermittedUseRepo.find).toHaveBeenCalledWith({
        where: { isActive: true },
        order: { name: 'ASC' },
      });
    });

    it('should filter by landCategoryId', async () => {
      const uses = [{ id: 1, name: 'Коммерция', landCategoryId: 5, isActive: true }];
      mockPermittedUseRepo.find.mockResolvedValue(uses);

      const result = await service.findAllPermittedUses(5);

      expect(result).toEqual(uses);
      expect(mockPermittedUseRepo.find).toHaveBeenCalledWith({
        where: { isActive: true, landCategoryId: 5 },
        order: { name: 'ASC' },
      });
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

      mockPermittedUseRepo.findOne.mockResolvedValue(null);
      mockPermittedUseRepo.create.mockReturnValue(created);
      mockPermittedUseRepo.save.mockResolvedValue(created);

      const result = await service.createPermittedUse(data);

      expect(result.name).toBe('Жилое строительство');
      expect(result.isActive).toBe(true);
    });

    it('should throw when permitted use with same name exists', async () => {
      const data = { name: 'Existing Use' };
      mockPermittedUseRepo.findOne.mockResolvedValue({ id: 1, name: 'Existing Use' });

      await expect(service.createPermittedUse(data)).rejects.toThrow(
        'Item already exists',
      );
    });
  });

  // ==================== Boundary Marker Types ====================

  describe('findAllBoundaryMarkerTypes', () => {
    it('should return active marker types', async () => {
      const types = [
        { id: 1, name: 'Бетонный столб', isActive: true },
      ];
      mockBoundaryMarkerTypeRepo.find.mockResolvedValue(types);

      const result = await service.findAllBoundaryMarkerTypes();

      expect(result).toEqual(types);
      expect(mockBoundaryMarkerTypeRepo.find).toHaveBeenCalledWith({
        where: { isActive: true },
        order: { name: 'ASC' },
      });
    });

    it('should return empty array when no types exist', async () => {
      mockBoundaryMarkerTypeRepo.find.mockResolvedValue([]);

      const result = await service.findAllBoundaryMarkerTypes();

      expect(result).toEqual([]);
    });
  });

  describe('createBoundaryMarkerType', () => {
    it('should create a boundary marker type', async () => {
      const data = {
        name: 'Бетонный столб',
        description: 'Стандартный межевой знак',
        materialRequirements: 'Бетон М200',
      };
      const created = { id: 1, ...data, isActive: true };

      mockBoundaryMarkerTypeRepo.findOne.mockResolvedValue(null);
      mockBoundaryMarkerTypeRepo.create.mockReturnValue(created);
      mockBoundaryMarkerTypeRepo.save.mockResolvedValue(created);

      const result = await service.createBoundaryMarkerType(data);

      expect(result.name).toBe('Бетонный столб');
      expect(result.isActive).toBe(true);
    });

    it('should create without optional fields', async () => {
      const data = { name: 'Металлический колышек' };
      const created = { id: 1, name: 'Металлический колышек', isActive: true };

      mockBoundaryMarkerTypeRepo.findOne.mockResolvedValue(null);
      mockBoundaryMarkerTypeRepo.create.mockReturnValue(created);
      mockBoundaryMarkerTypeRepo.save.mockResolvedValue(created);

      const result = await service.createBoundaryMarkerType(data);

      expect(result.name).toBe('Металлический колышек');
    });

    it('should throw when marker type with same name exists', async () => {
      const data = { name: 'Existing Type' };
      mockBoundaryMarkerTypeRepo.findOne.mockResolvedValue({
        id: 1,
        name: 'Existing Type',
      });

      await expect(service.createBoundaryMarkerType(data)).rejects.toThrow(
        'Boundary marker type already exists',
      );
    });
  });

  // ==================== Precision Standards ====================

  describe('findAllPrecisionStandards', () => {
    it('should return active precision standards sorted by landCategory', async () => {
      const standards = [
        {
          id: 1,
          landCategory: 'Земли сельхозназначения',
          maxAccuracyMt: 2.5,
          isActive: true,
        },
      ];
      mockPrecisionStandardRepo.find.mockResolvedValue(standards);

      const result = await service.findAllPrecisionStandards();

      expect(result).toEqual(standards);
      expect(mockPrecisionStandardRepo.find).toHaveBeenCalledWith({
        where: { isActive: true },
        order: { landCategory: 'ASC' },
      });
    });

    it('should return empty array when no standards exist', async () => {
      mockPrecisionStandardRepo.find.mockResolvedValue([]);

      const result = await service.findAllPrecisionStandards();

      expect(result).toEqual([]);
    });
  });

  describe('getPrecisionStandardByCategory', () => {
    it('should return standard for existing category', async () => {
      const standard = {
        id: 1,
        landCategory: 'Земли населённых пунктов',
        maxAccuracyMt: 1.0,
        isActive: true,
      };
      mockPrecisionStandardRepo.findOne.mockResolvedValue(standard);

      const result = await service.getPrecisionStandardByCategory(
        'Земли населённых пунктов',
      );

      expect(result).toEqual(standard);
      expect(mockPrecisionStandardRepo.findOne).toHaveBeenCalledWith({
        where: { landCategory: 'Земли населённых пунктов', isActive: true },
      });
    });

    it('should throw NotFoundException when category not found', async () => {
      mockPrecisionStandardRepo.findOne.mockResolvedValue(null);

      await expect(
        service.getPrecisionStandardByCategory('Nonexistent Category'),
      ).rejects.toThrow(NotFoundException);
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

      mockPrecisionStandardRepo.findOne.mockResolvedValue(null);
      mockPrecisionStandardRepo.create.mockReturnValue(created);
      mockPrecisionStandardRepo.save.mockResolvedValue(created);

      const result = await service.createPrecisionStandard(data);

      expect(result.landCategory).toBe('Земли сельхозназначения');
      expect(result.maxAccuracyMt).toBe(2.5);
      expect(result.isActive).toBe(true);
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

      mockPrecisionStandardRepo.findOne.mockResolvedValue(null);
      mockPrecisionStandardRepo.create.mockReturnValue(created);
      mockPrecisionStandardRepo.save.mockResolvedValue(created);

      const result = await service.createPrecisionStandard(data);

      expect(result.landCategory).toBe('Земли промышленности');
    });

    it('should throw when standard for same category exists', async () => {
      const data = {
        landCategory: 'Existing Category',
        maxAccuracyMt: 1.0,
        allowedAreaDeviation: 0.02,
        allowedPerimeterDeviation: 0.05,
        allowedPointDeviation: 0.1,
      };
      mockPrecisionStandardRepo.findOne.mockResolvedValue({
        id: 1,
        landCategory: 'Existing Category',
      });

      await expect(service.createPrecisionStandard(data)).rejects.toThrow(
        'Precision standard already exists',
      );
    });
  });
});
