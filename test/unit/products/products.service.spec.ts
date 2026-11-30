import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { ProductsService } from '../../../src/services/products.service';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { CategoryRepository } from '../../../src/repositories/category.repository';
import { SubcategoryRepository } from '../../../src/repositories/subcategory.repository';
import { MediaService } from '../../../src/services/media.service';
import { ProductModel } from '../../../src/models/product.model';

describe('ProductsService', () => {
	let service: ProductsService;

	const mockProduct: ProductModel = {
		id: '507f1f77bcf86cd799439099',
		name: 'Fender Stratocaster',
		slug: 'fender-stratocaster',
		description: 'Iconic electric guitar',
		price: 1199.99,
		stock: 15,
		images: [],
		categoryId: '507f1f77bcf86cd799439011',
		subcategoryId: '507f1f77bcf86cd799439022',
		specifications: { color: 'Sunburst' },
		rating: 4.8,
		reviewCount: 20,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockProductRepository = {
		create: vi.fn(),
		findById: vi.fn(),
		findBySlug: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		softDelete: vi.fn(),
		findAll: vi.fn(),
		findFeatured: vi.fn(),
		existsBySlug: vi.fn(),
	};

	const mockCategoryRepository = {
		existsById: vi.fn(),
	};

	const mockSubcategoryRepository = {
		findById: vi.fn(),
	};

	const mockMediaService = {
		cleanupProductImages: vi.fn(),
		cleanupOrphanedProductImages: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ProductsService,
				{
					provide: ProductRepository,
					useValue: mockProductRepository,
				},
				{
					provide: CategoryRepository,
					useValue: mockCategoryRepository,
				},
				{
					provide: SubcategoryRepository,
					useValue: mockSubcategoryRepository,
				},
				{
					provide: MediaService,
					useValue: mockMediaService,
				},
			],
		}).compile();

		service = module.get<ProductsService>(ProductsService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('create', () => {
		it('should create product successfully with valid category and subcategory', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(true);
			mockSubcategoryRepository.findById.mockResolvedValue({
				id: mockProduct.subcategoryId,
				name: 'Electric Guitars',
				categoryId: mockProduct.categoryId,
			});
			mockProductRepository.existsBySlug.mockResolvedValue(false);
			mockProductRepository.create.mockResolvedValue(mockProduct);

			const result = await service.create({
				name: 'Fender Stratocaster',
				description: 'Iconic electric guitar',
				price: 1199.99,
				stock: 15,
				categoryId: mockProduct.categoryId,
				subcategoryId: mockProduct.subcategoryId,
			});

			expect(result.id).toBe(mockProduct.id);
			expect(result.slug).toBe('fender-stratocaster');
		});

		it('should create product successfully without subcategory', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(true);
			mockProductRepository.existsBySlug.mockResolvedValue(false);
			mockProductRepository.create.mockResolvedValue({
				...mockProduct,
				subcategoryId: undefined,
			});

			const result = await service.create({
				name: 'Fender Stratocaster',
				description: 'Iconic electric guitar',
				price: 1199.99,
				stock: 15,
				categoryId: mockProduct.categoryId,
			});

			expect(result.id).toBe(mockProduct.id);
			expect(mockSubcategoryRepository.findById).not.toHaveBeenCalled();
		});

		it('should throw BadRequestException if category does not exist', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(false);

			await expect(
				service.create({
					name: 'Test',
					description: 'Test',
					price: 100,
					stock: 1,
					categoryId: 'missing-cat',
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if subcategory not found', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(true);
			mockSubcategoryRepository.findById.mockResolvedValue(null);

			await expect(
				service.create({
					name: 'Test',
					description: 'Test',
					price: 100,
					stock: 1,
					categoryId: mockProduct.categoryId,
					subcategoryId: 'missing-sub',
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if subcategory does not belong to category', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(true);
			mockSubcategoryRepository.findById.mockResolvedValue({
				id: 'other-sub',
				name: 'Keyboards',
				categoryId: 'different-cat-id',
			});

			await expect(
				service.create({
					name: 'Test',
					description: 'Test',
					price: 100,
					stock: 1,
					categoryId: mockProduct.categoryId,
					subcategoryId: 'other-sub',
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw ConflictException if slug already exists', async () => {
			mockCategoryRepository.existsById.mockResolvedValue(true);
			mockProductRepository.existsBySlug.mockResolvedValue(true);

			await expect(
				service.create({
					name: 'Fender Stratocaster',
					description: 'Iconic electric guitar',
					price: 1199.99,
					stock: 15,
					categoryId: mockProduct.categoryId,
				}),
			).rejects.toThrow(ConflictException);
		});
	});

	describe('findById', () => {
		it('should return product when found', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);

			const result = await service.findById(mockProduct.id);

			expect(result.id).toBe(mockProduct.id);
		});

		it('should throw NotFoundException if product not found', async () => {
			mockProductRepository.findById.mockResolvedValue(null);

			await expect(service.findById('missing')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('findBySlug', () => {
		it('should return product when found by slug', async () => {
			mockProductRepository.findBySlug.mockResolvedValue(mockProduct);

			const result = await service.findBySlug('fender-stratocaster');

			expect(result.slug).toBe('fender-stratocaster');
		});

		it('should throw NotFoundException if product not found by slug', async () => {
			mockProductRepository.findBySlug.mockResolvedValue(null);

			await expect(service.findBySlug('missing')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('update', () => {
		it('should update product without changing category or name', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.update.mockResolvedValue({
				...mockProduct,
				price: 1299.99,
			});

			const result = await service.update(mockProduct.id, {
				price: 1299.99,
			});

			expect(result.price).toBe(1299.99);
		});

		it('should clean up orphaned images when images are updated', async () => {
			const productWithImages = {
				...mockProduct,
				images: [
					{ url: 'url1', publicId: 'img1', order: 0 },
					{ url: 'url2', publicId: 'img2', order: 1 },
				],
			};
			mockProductRepository.findById.mockResolvedValue(productWithImages);
			mockProductRepository.update.mockResolvedValue({
				...productWithImages,
				images: [{ url: 'url2', publicId: 'img2', order: 0 }],
			});

			await service.update(mockProduct.id, {
				images: [{ url: 'url2', publicId: 'img2', order: 0 }],
			});

			expect(
				mockMediaService.cleanupOrphanedProductImages,
			).toHaveBeenCalledWith(productWithImages.images, [
				{ url: 'url2', publicId: 'img2', order: 0 },
			]);
		});

		it('should throw NotFoundException if product to update does not exist', async () => {
			mockProductRepository.findById.mockResolvedValue(null);

			await expect(
				service.update('missing', { price: 500 }),
			).rejects.toThrow(NotFoundException);
		});

		it('should validate new categoryId if provided', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockCategoryRepository.existsById.mockResolvedValue(false);

			await expect(
				service.update(mockProduct.id, {
					categoryId: 'new-non-existent-cat',
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should validate subcategoryId belongs to category', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockSubcategoryRepository.findById.mockResolvedValue({
				id: 'sub-x',
				name: 'Keyboards',
				categoryId: 'different-cat',
			});

			await expect(
				service.update(mockProduct.id, { subcategoryId: 'sub-x' }),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if subcategoryId not found', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockSubcategoryRepository.findById.mockResolvedValue(null);

			await expect(
				service.update(mockProduct.id, { subcategoryId: 'sub-x' }),
			).rejects.toThrow(BadRequestException);
		});

		it('should update slug when name changes', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.existsBySlug.mockResolvedValue(false);
			mockProductRepository.update.mockResolvedValue({
				...mockProduct,
				name: 'Gibson Les Paul',
				slug: 'gibson-les-paul',
			});

			const result = await service.update(mockProduct.id, {
				name: 'Gibson Les Paul',
			});

			expect(mockProductRepository.existsBySlug).toHaveBeenCalledWith(
				'gibson-les-paul',
				mockProduct.id,
			);
			expect(result.slug).toBe('gibson-les-paul');
		});

		it('should throw ConflictException if new name slug already exists', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.existsBySlug.mockResolvedValue(true);

			await expect(
				service.update(mockProduct.id, { name: 'Existing Name' }),
			).rejects.toThrow(ConflictException);
		});

		it('should throw NotFoundException if update returns null', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.update.mockResolvedValue(null);

			await expect(
				service.update(mockProduct.id, { price: 900 }),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('delete', () => {
		it('should perform soft delete by default', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.softDelete.mockResolvedValue({
				...mockProduct,
				isActive: false,
			});

			const result = await service.delete(mockProduct.id, false);

			expect(mockProductRepository.softDelete).toHaveBeenCalledWith(
				mockProduct.id,
			);
			expect(mockProductRepository.delete).not.toHaveBeenCalled();
			expect(result.message).toContain('deleted successfully');
		});

		it('should perform hard delete when hardDelete is true and clean up media', async () => {
			const productWithImages = {
				...mockProduct,
				images: [{ url: 'url1', publicId: 'img1', order: 0 }],
			};
			mockProductRepository.findById.mockResolvedValue(productWithImages);
			mockProductRepository.delete.mockResolvedValue(true);

			const result = await service.delete(mockProduct.id, true);

			expect(mockProductRepository.delete).toHaveBeenCalledWith(
				mockProduct.id,
			);
			expect(mockMediaService.cleanupProductImages).toHaveBeenCalledWith(
				productWithImages.images,
			);
			expect(mockProductRepository.softDelete).not.toHaveBeenCalled();
			expect(result.message).toContain('deleted successfully');
		});

		it('should throw NotFoundException if product not found', async () => {
			mockProductRepository.findById.mockResolvedValue(null);

			await expect(service.delete('missing')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('findAll', () => {
		it('should return paginated products', async () => {
			mockProductRepository.findAll.mockResolvedValue({
				products: [mockProduct],
				total: 1,
			});

			const result = await service.findAll({
				page: 1,
				limit: 10,
				search: 'Strat',
				minPrice: 500,
			});

			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
			expect(result.meta.page).toBe(1);
			expect(result.meta.pages).toBe(1);
			expect(result.meta.hasNextPage).toBe(false);
			expect(result.meta.hasPreviousPage).toBe(false);
		});
	});

	describe('findFeatured', () => {
		it('should return featured products', async () => {
			mockProductRepository.findFeatured.mockResolvedValue([mockProduct]);

			const result = await service.findFeatured(4);

			expect(mockProductRepository.findFeatured).toHaveBeenCalledWith(4);
			expect(result).toHaveLength(1);
		});
	});

	describe('setFeatured', () => {
		it('should update featured status', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.update.mockResolvedValue({
				...mockProduct,
				isFeatured: false,
			});

			const result = await service.setFeatured(mockProduct.id, false);

			expect(mockProductRepository.update).toHaveBeenCalledWith(
				mockProduct.id,
				{ isFeatured: false },
			);
			expect(result.isFeatured).toBe(false);
		});

		it('should throw NotFoundException if product not found', async () => {
			mockProductRepository.findById.mockResolvedValue(null);

			await expect(service.setFeatured('missing', true)).rejects.toThrow(
				NotFoundException,
			);
		});

		it('should throw NotFoundException if update returns null', async () => {
			mockProductRepository.findById.mockResolvedValue(mockProduct);
			mockProductRepository.update.mockResolvedValue(null);

			await expect(
				service.setFeatured(mockProduct.id, true),
			).rejects.toThrow(NotFoundException);
		});
	});
});
