import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from '../../../src/controllers/categories.controller';
import { CategoriesService } from '../../../src/services/categories.service';
import {
	CategoryResponseDto,
	SubcategoryResponseDto,
} from '../../../src/dto/categories';

describe('CategoriesController', () => {
	let controller: CategoriesController;

	const mockCategoryDto: CategoryResponseDto = {
		id: '507f1f77bcf86cd799439011',
		name: 'Guitars',
		slug: 'guitars',
		description: 'All kinds of guitars',
		image: 'https://example.com/cat.jpg',
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockSubcategoryDto: SubcategoryResponseDto = {
		id: '507f1f77bcf86cd799439022',
		name: 'Electric Guitars',
		slug: 'electric-guitars',
		categoryId: '507f1f77bcf86cd799439011',
		description: 'Solid body guitars',
		image: 'https://example.com/sub.jpg',
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockCategoriesService = {
		findAll: vi.fn(),
		findAllSubcategories: vi.fn(),
		findBySlug: vi.fn(),
		findById: vi.fn(),
		findSubcategoriesByCategoryId: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		createSubcategory: vi.fn(),
		findSubcategoryById: vi.fn(),
		updateSubcategory: vi.fn(),
		deleteSubcategory: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			controllers: [CategoriesController],
			providers: [
				{
					provide: CategoriesService,
					useValue: mockCategoriesService,
				},
			],
		}).compile();

		controller = module.get<CategoriesController>(CategoriesController);
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	describe('findAll', () => {
		it('should call findAll with activeOnly=true when activeOnly is undefined or "true"', async () => {
			mockCategoriesService.findAll.mockResolvedValue([mockCategoryDto]);

			const result = await controller.findAll(undefined);

			expect(mockCategoriesService.findAll).toHaveBeenCalledWith(true);
			expect(result).toEqual([mockCategoryDto]);
		});

		it('should call findAll with activeOnly=false when activeOnly is "false"', async () => {
			mockCategoriesService.findAll.mockResolvedValue([mockCategoryDto]);

			const result = await controller.findAll('false');

			expect(mockCategoriesService.findAll).toHaveBeenCalledWith(false);
			expect(result).toEqual([mockCategoryDto]);
		});
	});

	describe('findAllSubcategories', () => {
		it('should return all subcategories', async () => {
			mockCategoriesService.findAllSubcategories.mockResolvedValue([
				mockSubcategoryDto,
			]);

			const result = await controller.findAllSubcategories();

			expect(
				mockCategoriesService.findAllSubcategories,
			).toHaveBeenCalledWith(true);
			expect(result).toEqual([mockSubcategoryDto]);
		});
	});

	describe('findBySlug', () => {
		it('should find category by slug', async () => {
			mockCategoriesService.findBySlug.mockResolvedValue(mockCategoryDto);

			const result = await controller.findBySlug('guitars');

			expect(mockCategoriesService.findBySlug).toHaveBeenCalledWith(
				'guitars',
			);
			expect(result).toEqual(mockCategoryDto);
		});
	});

	describe('findById', () => {
		it('should find category by id', async () => {
			mockCategoriesService.findById.mockResolvedValue(mockCategoryDto);

			const result = await controller.findById(mockCategoryDto.id);

			expect(mockCategoriesService.findById).toHaveBeenCalledWith(
				mockCategoryDto.id,
			);
			expect(result).toEqual(mockCategoryDto);
		});
	});

	describe('findSubcategoriesByCategoryId', () => {
		it('should get subcategories by category id', async () => {
			mockCategoriesService.findSubcategoriesByCategoryId.mockResolvedValue(
				[mockSubcategoryDto],
			);

			const result = await controller.findSubcategoriesByCategoryId(
				mockCategoryDto.id,
			);

			expect(
				mockCategoriesService.findSubcategoriesByCategoryId,
			).toHaveBeenCalledWith(mockCategoryDto.id, true);
			expect(result).toEqual([mockSubcategoryDto]);
		});
	});

	describe('create', () => {
		it('should create category', async () => {
			const dto = {
				name: 'Guitars',
				description: 'All kinds of guitars',
			};
			mockCategoriesService.create.mockResolvedValue(mockCategoryDto);

			const result = await controller.create(dto);

			expect(mockCategoriesService.create).toHaveBeenCalledWith(dto);
			expect(result).toEqual(mockCategoryDto);
		});
	});

	describe('update', () => {
		it('should update category', async () => {
			const dto = { name: 'Acoustic Guitars' };
			mockCategoriesService.update.mockResolvedValue({
				...mockCategoryDto,
				name: 'Acoustic Guitars',
			});

			const result = await controller.update(mockCategoryDto.id, dto);

			expect(mockCategoriesService.update).toHaveBeenCalledWith(
				mockCategoryDto.id,
				dto,
			);
			expect(result.name).toBe('Acoustic Guitars');
		});
	});

	describe('delete', () => {
		it('should delete category', async () => {
			const response = { message: 'Category deleted successfully' };
			mockCategoriesService.delete.mockResolvedValue(response);

			const result = await controller.delete(mockCategoryDto.id);

			expect(mockCategoriesService.delete).toHaveBeenCalledWith(
				mockCategoryDto.id,
			);
			expect(result).toEqual(response);
		});
	});

	describe('createSubcategory', () => {
		it('should create subcategory', async () => {
			const dto = {
				name: 'Electric Guitars',
				categoryId: mockCategoryDto.id,
			};
			mockCategoriesService.createSubcategory.mockResolvedValue(
				mockSubcategoryDto,
			);

			const result = await controller.createSubcategory(dto);

			expect(
				mockCategoriesService.createSubcategory,
			).toHaveBeenCalledWith(dto);
			expect(result).toEqual(mockSubcategoryDto);
		});
	});

	describe('findSubcategoryById', () => {
		it('should find subcategory by id', async () => {
			mockCategoriesService.findSubcategoryById.mockResolvedValue(
				mockSubcategoryDto,
			);

			const result = await controller.findSubcategoryById(
				mockSubcategoryDto.id,
			);

			expect(
				mockCategoriesService.findSubcategoryById,
			).toHaveBeenCalledWith(mockSubcategoryDto.id);
			expect(result).toEqual(mockSubcategoryDto);
		});
	});

	describe('updateSubcategory', () => {
		it('should update subcategory', async () => {
			const dto = { name: 'Bass Guitars' };
			mockCategoriesService.updateSubcategory.mockResolvedValue({
				...mockSubcategoryDto,
				name: 'Bass Guitars',
			});

			const result = await controller.updateSubcategory(
				mockSubcategoryDto.id,
				dto,
			);

			expect(
				mockCategoriesService.updateSubcategory,
			).toHaveBeenCalledWith(mockSubcategoryDto.id, dto);
			expect(result.name).toBe('Bass Guitars');
		});
	});

	describe('deleteSubcategory', () => {
		it('should delete subcategory', async () => {
			const response = { message: 'Subcategory deleted successfully' };
			mockCategoriesService.deleteSubcategory.mockResolvedValue(response);

			const result = await controller.deleteSubcategory(
				mockSubcategoryDto.id,
			);

			expect(
				mockCategoriesService.deleteSubcategory,
			).toHaveBeenCalledWith(mockSubcategoryDto.id);
			expect(result).toEqual(response);
		});
	});
});
