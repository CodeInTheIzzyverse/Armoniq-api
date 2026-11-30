import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { CategoriesService } from '../../../src/services/categories.service';
import { CategoryRepository } from '../../../src/repositories/category.repository';
import { SubcategoryRepository } from '../../../src/repositories/subcategory.repository';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { CategoryModel } from '../../../src/models/category.model';
import { SubcategoryModel } from '../../../src/models/subcategory.model';

describe('CategoriesService', () => {
	let service: CategoriesService;

	const mockCategory: CategoryModel = {
		id: '507f1f77bcf86cd799439011',
		name: 'Guitars',
		slug: 'guitars',
		description: 'All kinds of guitars',
		image: 'https://example.com/cat.jpg',
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockSubcategory: SubcategoryModel = {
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

	const mockCategoryRepository = {
		create: vi.fn(),
		findAll: vi.fn(),
		findById: vi.fn(),
		findBySlug: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		existsBySlug: vi.fn(),
		existsById: vi.fn(),
	};

	const mockSubcategoryRepository = {
		create: vi.fn(),
		findAll: vi.fn(),
		findById: vi.fn(),
		findBySlug: vi.fn(),
		findByCategoryId: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		countByCategoryId: vi.fn(),
		existsBySlug: vi.fn(),
		existsById: vi.fn(),
	};

	const mockProductRepository = {
		countByCategoryId: vi.fn(),
		countBySubcategoryId: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CategoriesService,
				{
					provide: CategoryRepository,
					useValue: mockCategoryRepository,
				},
				{
					provide: SubcategoryRepository,
					useValue: mockSubcategoryRepository,
				},
				{
					provide: ProductRepository,
					useValue: mockProductRepository,
				},
			],
		}).compile();

		service = module.get<CategoriesService>(CategoriesService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('Category operations', () => {
		describe('create', () => {
			it('should create category with generated slug', async () => {
				mockCategoryRepository.existsBySlug.mockResolvedValue(false);
				mockCategoryRepository.create.mockResolvedValue(mockCategory);

				const result = await service.create({
					name: 'Guitars',
					description: 'All kinds of guitars',
					isActive: true,
				});

				expect(
					mockCategoryRepository.existsBySlug,
				).toHaveBeenCalledWith('guitars');
				expect(result.slug).toBe('guitars');
				expect(result.name).toBe('Guitars');
			});

			it('should default isActive to true if omitted', async () => {
				mockCategoryRepository.existsBySlug.mockResolvedValue(false);
				mockCategoryRepository.create.mockResolvedValue(mockCategory);

				await service.create({
					name: 'Guitars',
				});

				expect(mockCategoryRepository.create).toHaveBeenCalledWith(
					expect.objectContaining({ isActive: true }),
				);
			});

			it('should throw ConflictException if slug already exists', async () => {
				mockCategoryRepository.existsBySlug.mockResolvedValue(true);

				await expect(
					service.create({
						name: 'Guitars',
					}),
				).rejects.toThrow(ConflictException);
			});
		});

		describe('findAll', () => {
			it('should return all categories mapped to DTO', async () => {
				mockCategoryRepository.findAll.mockResolvedValue([
					mockCategory,
				]);

				const result = await service.findAll(false);

				expect(mockCategoryRepository.findAll).toHaveBeenCalledWith(
					false,
				);
				expect(result).toHaveLength(1);
				expect(result[0].id).toBe(mockCategory.id);
			});
		});

		describe('findById', () => {
			it('should return category when found', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);

				const result = await service.findById(mockCategory.id);

				expect(result.id).toBe(mockCategory.id);
			});

			it('should throw NotFoundException when category not found', async () => {
				mockCategoryRepository.findById.mockResolvedValue(null);

				await expect(service.findById('non-existent')).rejects.toThrow(
					NotFoundException,
				);
			});
		});

		describe('findBySlug', () => {
			it('should return category when found by slug', async () => {
				mockCategoryRepository.findBySlug.mockResolvedValue(
					mockCategory,
				);

				const result = await service.findBySlug('guitars');

				expect(result.slug).toBe('guitars');
			});

			it('should throw NotFoundException when slug not found', async () => {
				mockCategoryRepository.findBySlug.mockResolvedValue(null);

				await expect(service.findBySlug('guitars')).rejects.toThrow(
					NotFoundException,
				);
			});
		});

		describe('update', () => {
			it('should update category without changing slug if name is not changed', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockCategoryRepository.update.mockResolvedValue({
					...mockCategory,
					description: 'Updated desc',
				});

				const result = await service.update(mockCategory.id, {
					description: 'Updated desc',
				});

				expect(
					mockCategoryRepository.existsBySlug,
				).not.toHaveBeenCalled();
				expect(result.description).toBe('Updated desc');
			});

			it('should update slug if name is changed and unique', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockCategoryRepository.existsBySlug.mockResolvedValue(false);
				mockCategoryRepository.update.mockResolvedValue({
					...mockCategory,
					name: 'Acoustic Guitars',
					slug: 'acoustic-guitars',
				});

				const result = await service.update(mockCategory.id, {
					name: 'Acoustic Guitars',
				});

				expect(
					mockCategoryRepository.existsBySlug,
				).toHaveBeenCalledWith('acoustic-guitars', mockCategory.id);
				expect(result.slug).toBe('acoustic-guitars');
			});

			it('should throw ConflictException if new name slug already exists', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockCategoryRepository.existsBySlug.mockResolvedValue(true);

				await expect(
					service.update(mockCategory.id, {
						name: 'Existing Name',
					}),
				).rejects.toThrow(ConflictException);
			});

			it('should throw NotFoundException if category does not exist', async () => {
				mockCategoryRepository.findById.mockResolvedValue(null);

				await expect(
					service.update('missing', { name: 'New' }),
				).rejects.toThrow(NotFoundException);
			});

			it('should throw NotFoundException if update returns null', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockCategoryRepository.update.mockResolvedValue(null);

				await expect(
					service.update(mockCategory.id, { description: 'New' }),
				).rejects.toThrow(NotFoundException);
			});
		});

		describe('delete', () => {
			it('should delete category if no subcategories or products linked', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockSubcategoryRepository.countByCategoryId.mockResolvedValue(
					0,
				);
				mockProductRepository.countByCategoryId.mockResolvedValue(0);
				mockCategoryRepository.delete.mockResolvedValue(true);

				const result = await service.delete(mockCategory.id);

				expect(result.message).toContain('deleted successfully');
				expect(mockCategoryRepository.delete).toHaveBeenCalledWith(
					mockCategory.id,
				);
			});

			it('should throw NotFoundException if category to delete does not exist', async () => {
				mockCategoryRepository.findById.mockResolvedValue(null);

				await expect(service.delete('missing')).rejects.toThrow(
					NotFoundException,
				);
			});

			it('should throw BadRequestException if subcategories exist', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockSubcategoryRepository.countByCategoryId.mockResolvedValue(
					2,
				);

				await expect(service.delete(mockCategory.id)).rejects.toThrow(
					BadRequestException,
				);
			});

			it('should throw BadRequestException if products exist', async () => {
				mockCategoryRepository.findById.mockResolvedValue(mockCategory);
				mockSubcategoryRepository.countByCategoryId.mockResolvedValue(
					0,
				);
				mockProductRepository.countByCategoryId.mockResolvedValue(5);

				await expect(service.delete(mockCategory.id)).rejects.toThrow(
					BadRequestException,
				);
			});
		});
	});

	describe('Subcategory operations', () => {
		describe('createSubcategory', () => {
			it('should create subcategory successfully', async () => {
				mockCategoryRepository.existsById.mockResolvedValue(true);
				mockSubcategoryRepository.existsBySlug.mockResolvedValue(false);
				mockSubcategoryRepository.create.mockResolvedValue(
					mockSubcategory,
				);

				const result = await service.createSubcategory({
					name: 'Electric Guitars',
					categoryId: mockCategory.id,
					description: 'Solid body',
				});

				expect(result.slug).toBe('electric-guitars');
				expect(result.categoryId).toBe(mockCategory.id);
			});

			it('should throw BadRequestException if parent category does not exist', async () => {
				mockCategoryRepository.existsById.mockResolvedValue(false);

				await expect(
					service.createSubcategory({
						name: 'Electric Guitars',
						categoryId: 'missing-parent',
					}),
				).rejects.toThrow(BadRequestException);
			});

			it('should throw ConflictException if slug already exists', async () => {
				mockCategoryRepository.existsById.mockResolvedValue(true);
				mockSubcategoryRepository.existsBySlug.mockResolvedValue(true);

				await expect(
					service.createSubcategory({
						name: 'Electric Guitars',
						categoryId: mockCategory.id,
					}),
				).rejects.toThrow(ConflictException);
			});
		});

		describe('findAllSubcategories', () => {
			it('should return all subcategories', async () => {
				mockSubcategoryRepository.findAll.mockResolvedValue([
					mockSubcategory,
				]);

				const result = await service.findAllSubcategories(
					false,
					mockCategory.id,
				);

				expect(mockSubcategoryRepository.findAll).toHaveBeenCalledWith(
					false,
					mockCategory.id,
				);
				expect(result).toHaveLength(1);
			});
		});

		describe('findSubcategoryById', () => {
			it('should return subcategory when found', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);

				const result = await service.findSubcategoryById(
					mockSubcategory.id,
				);

				expect(result.id).toBe(mockSubcategory.id);
			});

			it('should throw NotFoundException when not found', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(null);

				await expect(
					service.findSubcategoryById('missing'),
				).rejects.toThrow(NotFoundException);
			});
		});

		describe('findSubcategoryBySlug', () => {
			it('should return subcategory when found', async () => {
				mockSubcategoryRepository.findBySlug.mockResolvedValue(
					mockSubcategory,
				);

				const result =
					await service.findSubcategoryBySlug('electric-guitars');

				expect(result.slug).toBe('electric-guitars');
			});

			it('should throw NotFoundException when not found', async () => {
				mockSubcategoryRepository.findBySlug.mockResolvedValue(null);

				await expect(
					service.findSubcategoryBySlug('missing'),
				).rejects.toThrow(NotFoundException);
			});
		});

		describe('findSubcategoriesByCategoryId', () => {
			it('should return subcategories when parent exists', async () => {
				mockCategoryRepository.existsById.mockResolvedValue(true);
				mockSubcategoryRepository.findByCategoryId.mockResolvedValue([
					mockSubcategory,
				]);

				const result = await service.findSubcategoriesByCategoryId(
					mockCategory.id,
					true,
				);

				expect(result).toHaveLength(1);
				expect(
					mockSubcategoryRepository.findByCategoryId,
				).toHaveBeenCalledWith(mockCategory.id, true);
			});

			it('should throw NotFoundException when parent category does not exist', async () => {
				mockCategoryRepository.existsById.mockResolvedValue(false);

				await expect(
					service.findSubcategoriesByCategoryId('missing'),
				).rejects.toThrow(NotFoundException);
			});
		});

		describe('updateSubcategory', () => {
			it('should update subcategory without changing slug or categoryId', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockSubcategoryRepository.update.mockResolvedValue({
					...mockSubcategory,
					description: 'New desc',
				});

				const result = await service.updateSubcategory(
					mockSubcategory.id,
					{
						description: 'New desc',
					},
				);

				expect(result.description).toBe('New desc');
			});

			it('should validate new parent category if categoryId provided', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockCategoryRepository.existsById.mockResolvedValue(false);

				await expect(
					service.updateSubcategory(mockSubcategory.id, {
						categoryId: 'missing-cat',
					}),
				).rejects.toThrow(BadRequestException);
			});

			it('should update slug if name is changed and unique', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockSubcategoryRepository.existsBySlug.mockResolvedValue(false);
				mockSubcategoryRepository.update.mockResolvedValue({
					...mockSubcategory,
					name: 'Bass Guitars',
					slug: 'bass-guitars',
				});

				const result = await service.updateSubcategory(
					mockSubcategory.id,
					{
						name: 'Bass Guitars',
					},
				);

				expect(
					mockSubcategoryRepository.existsBySlug,
				).toHaveBeenCalledWith('bass-guitars', mockSubcategory.id);
				expect(result.slug).toBe('bass-guitars');
			});

			it('should throw ConflictException if new subcategory slug exists', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockSubcategoryRepository.existsBySlug.mockResolvedValue(true);

				await expect(
					service.updateSubcategory(mockSubcategory.id, {
						name: 'Existing Subcategory',
					}),
				).rejects.toThrow(ConflictException);
			});

			it('should throw NotFoundException if subcategory not found', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(null);

				await expect(
					service.updateSubcategory('missing', { name: 'Test' }),
				).rejects.toThrow(NotFoundException);
			});

			it('should throw NotFoundException if update returns null', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockSubcategoryRepository.update.mockResolvedValue(null);

				await expect(
					service.updateSubcategory(mockSubcategory.id, {
						description: 'New',
					}),
				).rejects.toThrow(NotFoundException);
			});
		});

		describe('deleteSubcategory', () => {
			it('should delete subcategory when no products are associated', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockProductRepository.countBySubcategoryId.mockResolvedValue(0);
				mockSubcategoryRepository.delete.mockResolvedValue(true);

				const result = await service.deleteSubcategory(
					mockSubcategory.id,
				);

				expect(result.message).toContain('deleted successfully');
				expect(mockSubcategoryRepository.delete).toHaveBeenCalledWith(
					mockSubcategory.id,
				);
			});

			it('should throw NotFoundException if subcategory not found', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(null);

				await expect(
					service.deleteSubcategory('missing'),
				).rejects.toThrow(NotFoundException);
			});

			it('should throw BadRequestException if products are associated with subcategory', async () => {
				mockSubcategoryRepository.findById.mockResolvedValue(
					mockSubcategory,
				);
				mockProductRepository.countBySubcategoryId.mockResolvedValue(3);

				await expect(
					service.deleteSubcategory(mockSubcategory.id),
				).rejects.toThrow(BadRequestException);
			});
		});
	});
});
