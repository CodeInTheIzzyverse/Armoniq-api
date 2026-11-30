import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { Product } from '../../../src/database/schemas/product.schema';

describe('ProductRepository', () => {
	let repository: ProductRepository;

	const mockValidId = new Types.ObjectId().toString();
	const mockCategoryId = new Types.ObjectId().toString();
	const mockSubcategoryId = new Types.ObjectId().toString();

	const mockProductDoc = {
		_id: new Types.ObjectId(mockValidId),
		name: 'Fender American Professional II Stratocaster',
		slug: 'fender-american-professional-ii-stratocaster',
		description: 'The benchmark standard electric guitar',
		price: 1799.99,
		stock: 12,
		images: [
			{
				url: 'https://example.com/guitar.jpg',
				publicId: 'armoniq/products/guitar',
				alt: 'Front view',
				order: 0,
			},
		],
		categoryId: new Types.ObjectId(mockCategoryId),
		subcategoryId: new Types.ObjectId(mockSubcategoryId),
		specifications: { body: 'Alder', neck: 'Maple' },
		rating: 4.9,
		reviewCount: 38,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockProductModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockProductDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ProductRepository,
				{
					provide: getModelToken(Product.name),
					useValue: MockProductModel,
				},
			],
		}).compile();

		repository = module.get<ProductRepository>(ProductRepository);
	});

	it('should be defined', () => {
		expect(repository).toBeDefined();
	});

	describe('create', () => {
		it('should create product with categoryId and subcategoryId', async () => {
			const data = {
				name: 'Fender Stratocaster',
				slug: 'fender-stratocaster',
				description: 'Standard',
				price: 999.99,
				stock: 10,
				categoryId: mockCategoryId,
				subcategoryId: mockSubcategoryId,
				images: [],
				specifications: {},
				isFeatured: false,
				isActive: true,
			};

			const result = await repository.create(data);

			expect(result).toBeDefined();
			expect(result.id).toBe(mockValidId);
			expect(result.name).toBe(data.name);
		});

		it('should create product without subcategoryId', async () => {
			const data = {
				name: 'Fender Stratocaster',
				slug: 'fender-stratocaster',
				description: 'Standard',
				price: 999.99,
				stock: 10,
				categoryId: mockCategoryId,
				images: [],
				specifications: {},
				isFeatured: false,
				isActive: true,
			};

			const result = await repository.create(data);

			expect(result).toBeDefined();
			expect(result.id).toBe(mockValidId);
		});
	});

	describe('findById', () => {
		it('should return null if id is not valid ObjectId', async () => {
			const result = await repository.findById('bad-id');
			expect(result).toBeNull();
		});

		it('should return mapped product if found', async () => {
			const exec = vi.fn().mockResolvedValue(mockProductDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidId);

			expect(MockProductModel.findById).toHaveBeenCalledWith(mockValidId);
			expect(result?.id).toBe(mockValidId);
			expect(result?.images).toHaveLength(1);
		});

		it('should return null if product not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidId);

			expect(result).toBeNull();
		});
	});

	describe('findBySlug', () => {
		it('should find product by slug', async () => {
			const exec = vi.fn().mockResolvedValue(mockProductDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug(
				'fender-american-professional-ii-stratocaster',
			);

			expect(MockProductModel.findOne).toHaveBeenCalledWith({
				slug: 'fender-american-professional-ii-stratocaster',
			});
			expect(result?.id).toBe(mockValidId);
		});

		it('should return null if slug not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug('missing-slug');

			expect(result).toBeNull();
		});
	});

	describe('update', () => {
		it('should return null if id is invalid', async () => {
			const result = await repository.update('bad-id', { price: 899 });
			expect(result).toBeNull();
		});

		it('should update product with new categoryId and subcategoryId', async () => {
			const newCat = new Types.ObjectId().toString();
			const newSub = new Types.ObjectId().toString();
			const updatedDoc = {
				...mockProductDoc,
				categoryId: new Types.ObjectId(newCat),
				subcategoryId: new Types.ObjectId(newSub),
				price: 1999,
			};

			const exec = vi.fn().mockResolvedValue(updatedDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidId, {
				categoryId: newCat,
				subcategoryId: newSub,
				price: 1999,
			});

			expect(MockProductModel.findByIdAndUpdate).toHaveBeenCalled();
			expect(result?.price).toBe(1999);
		});

		it('should return null if update target not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidId, { price: 999 });

			expect(result).toBeNull();
		});
	});

	describe('delete and softDelete', () => {
		it('delete should return false for invalid id', async () => {
			const result = await repository.delete('bad-id');
			expect(result).toBe(false);
		});

		it('delete should return true on success', async () => {
			const exec = vi.fn().mockResolvedValue(mockProductDoc);
			MockProductModel.findByIdAndDelete.mockReturnValue({ exec });

			const result = await repository.delete(mockValidId);

			expect(result).toBe(true);
		});

		it('softDelete should update isActive to false', async () => {
			const exec = vi.fn().mockResolvedValue({
				...mockProductDoc,
				isActive: false,
			});
			const lean = vi.fn().mockReturnValue({ exec });
			MockProductModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.softDelete(mockValidId);

			expect(result?.isActive).toBe(false);
		});
	});

	describe('findAll with filters, sorting, and pagination', () => {
		it('should query with all filter options and asc sort', async () => {
			const execFind = vi.fn().mockResolvedValue([mockProductDoc]);
			const lean = vi.fn().mockReturnValue({ exec: execFind });
			const limitFn = vi.fn().mockReturnValue({ lean });
			const skipFn = vi.fn().mockReturnValue({ limit: limitFn });
			const sortFn = vi.fn().mockReturnValue({ skip: skipFn });
			MockProductModel.find.mockReturnValue({ sort: sortFn });

			const execCount = vi.fn().mockResolvedValue(1);
			MockProductModel.countDocuments.mockReturnValue({
				exec: execCount,
			});

			const filter = {
				isActive: true,
				isFeatured: true,
				categoryId: mockCategoryId,
				subcategoryId: mockSubcategoryId,
				minPrice: 500,
				maxPrice: 2000,
				minRating: 4.5,
				inStock: true,
				search: 'Stratocaster',
			};

			const result = await repository.findAll(filter, 0, 10, {
				sortBy: 'price',
				sortOrder: 'asc',
			});

			expect(MockProductModel.find).toHaveBeenCalledWith(
				expect.objectContaining({
					isActive: true,
					isFeatured: true,
					price: { $gte: 500, $lte: 2000 },
					rating: { $gte: 4.5 },
					stock: { $gt: 0 },
					$or: [
						{ name: { $regex: 'Stratocaster', $options: 'i' } },
						{
							description: {
								$regex: 'Stratocaster',
								$options: 'i',
							},
						},
					],
				}),
			);
			expect(sortFn).toHaveBeenCalledWith({ price: 1 });
			expect(skipFn).toHaveBeenCalledWith(0);
			expect(limitFn).toHaveBeenCalledWith(10);
			expect(result.products).toHaveLength(1);
			expect(result.total).toBe(1);
		});

		it('should query with out-of-stock filter and default desc sort', async () => {
			const execFind = vi.fn().mockResolvedValue([]);
			const lean = vi.fn().mockReturnValue({ exec: execFind });
			const limitFn = vi.fn().mockReturnValue({ lean });
			const skipFn = vi.fn().mockReturnValue({ limit: limitFn });
			const sortFn = vi.fn().mockReturnValue({ skip: skipFn });
			MockProductModel.find.mockReturnValue({ sort: sortFn });

			const execCount = vi.fn().mockResolvedValue(0);
			MockProductModel.countDocuments.mockReturnValue({
				exec: execCount,
			});

			const result = await repository.findAll(
				{ inStock: false, minPrice: 100 },
				10,
				20,
			);

			expect(MockProductModel.find).toHaveBeenCalledWith(
				expect.objectContaining({
					stock: 0,
					price: { $gte: 100 },
				}),
			);
			expect(sortFn).toHaveBeenCalledWith({ createdAt: -1 });
			expect(result.total).toBe(0);
		});

		it('should query with maxPrice only', async () => {
			const execFind = vi.fn().mockResolvedValue([]);
			const lean = vi.fn().mockReturnValue({ exec: execFind });
			const limitFn = vi.fn().mockReturnValue({ lean });
			const skipFn = vi.fn().mockReturnValue({ limit: limitFn });
			const sortFn = vi.fn().mockReturnValue({ skip: skipFn });
			MockProductModel.find.mockReturnValue({ sort: sortFn });

			const execCount = vi.fn().mockResolvedValue(0);
			MockProductModel.countDocuments.mockReturnValue({
				exec: execCount,
			});

			await repository.findAll({ maxPrice: 300 }, 0, 10);

			expect(MockProductModel.find).toHaveBeenCalledWith(
				expect.objectContaining({
					price: { $lte: 300 },
				}),
			);
		});
	});

	describe('findFeatured', () => {
		it('should find active featured products limited to requested amount', async () => {
			const exec = vi.fn().mockResolvedValue([mockProductDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const limitFn = vi.fn().mockReturnValue({ lean });
			const sortFn = vi.fn().mockReturnValue({ limit: limitFn });
			MockProductModel.find.mockReturnValue({ sort: sortFn });

			const result = await repository.findFeatured(5);

			expect(MockProductModel.find).toHaveBeenCalledWith({
				isFeatured: true,
				isActive: true,
			});
			expect(sortFn).toHaveBeenCalledWith({ rating: -1, createdAt: -1 });
			expect(limitFn).toHaveBeenCalledWith(5);
			expect(result).toHaveLength(1);
		});
	});

	describe('countByCategoryId and countBySubcategoryId', () => {
		it('countByCategoryId should return 0 for invalid id', async () => {
			expect(await repository.countByCategoryId('invalid')).toBe(0);
		});

		it('countByCategoryId should return count for valid id', async () => {
			const exec = vi.fn().mockResolvedValue(4);
			MockProductModel.countDocuments.mockReturnValue({ exec });

			expect(await repository.countByCategoryId(mockCategoryId)).toBe(4);
		});

		it('countBySubcategoryId should return 0 for invalid id', async () => {
			expect(await repository.countBySubcategoryId('invalid')).toBe(0);
		});

		it('countBySubcategoryId should return count for valid id', async () => {
			const exec = vi.fn().mockResolvedValue(2);
			MockProductModel.countDocuments.mockReturnValue({ exec });

			expect(
				await repository.countBySubcategoryId(mockSubcategoryId),
			).toBe(2);
		});
	});

	describe('existsBySlug and existsById', () => {
		it('existsBySlug should check slug existence with and without excludeId', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockProductModel.countDocuments.mockReturnValue({ exec });

			expect(await repository.existsBySlug('fender-strat')).toBe(true);

			const otherId = new Types.ObjectId().toString();
			expect(await repository.existsBySlug('fender-strat', otherId)).toBe(
				true,
			);
		});

		it('existsById should return false for invalid id', async () => {
			expect(await repository.existsById('invalid')).toBe(false);
		});

		it('existsById should return true when count > 0', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockProductModel.countDocuments.mockReturnValue({ exec });

			expect(await repository.existsById(mockValidId)).toBe(true);
		});
	});
});
