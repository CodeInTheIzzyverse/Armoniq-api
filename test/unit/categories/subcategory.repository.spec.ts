import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { SubcategoryRepository } from '../../../src/repositories/subcategory.repository';
import { Subcategory } from '../../../src/database/schemas/subcategory.schema';

describe('SubcategoryRepository', () => {
	let repository: SubcategoryRepository;

	const mockValidCategoryId = new Types.ObjectId().toString();
	const mockValidSubcategoryId = new Types.ObjectId().toString();

	const mockSubcategoryDoc = {
		_id: new Types.ObjectId(mockValidSubcategoryId),
		name: 'Electric Guitars',
		slug: 'electric-guitars',
		categoryId: new Types.ObjectId(mockValidCategoryId),
		description: 'Solid body guitars',
		image: 'https://example.com/electric.jpg',
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockSubcategoryModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockSubcategoryDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				SubcategoryRepository,
				{
					provide: getModelToken(Subcategory.name),
					useValue: MockSubcategoryModel,
				},
			],
		}).compile();

		repository = module.get<SubcategoryRepository>(SubcategoryRepository);
	});

	it('should be defined', () => {
		expect(repository).toBeDefined();
	});

	describe('create', () => {
		it('should create and return mapped subcategory model', async () => {
			const data = {
				name: 'Electric Guitars',
				slug: 'electric-guitars',
				categoryId: mockValidCategoryId,
				description: 'Solid body guitars',
				isActive: true,
			};

			const result = await repository.create(data);

			expect(result).toBeDefined();
			expect(result.name).toBe(data.name);
			expect(result.categoryId).toBe(mockValidCategoryId);
		});
	});

	describe('findAll', () => {
		it('should find all with default parameters', async () => {
			const exec = vi.fn().mockResolvedValue([mockSubcategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockSubcategoryModel.find.mockReturnValue({ sort });

			const result = await repository.findAll();

			expect(MockSubcategoryModel.find).toHaveBeenCalledWith({});
			expect(result).toHaveLength(1);
			expect(result[0].id).toBe(mockValidSubcategoryId);
		});

		it('should filter by active and categoryId', async () => {
			const exec = vi.fn().mockResolvedValue([mockSubcategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockSubcategoryModel.find.mockReturnValue({ sort });

			const result = await repository.findAll(true, mockValidCategoryId);

			expect(MockSubcategoryModel.find).toHaveBeenCalledWith({
				isActive: true,
				categoryId: new Types.ObjectId(mockValidCategoryId),
			});
			expect(result).toHaveLength(1);
		});
	});

	describe('findById', () => {
		it('should return null for invalid ObjectId', async () => {
			const result = await repository.findById('bad-id');
			expect(result).toBeNull();
		});

		it('should return mapped subcategory if found', async () => {
			const exec = vi.fn().mockResolvedValue(mockSubcategoryDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidSubcategoryId);

			expect(result?.id).toBe(mockValidSubcategoryId);
		});

		it('should return null if not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidSubcategoryId);

			expect(result).toBeNull();
		});
	});

	describe('findBySlug', () => {
		it('should find subcategory by slug', async () => {
			const exec = vi.fn().mockResolvedValue(mockSubcategoryDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug('Electric-Guitars');

			expect(MockSubcategoryModel.findOne).toHaveBeenCalledWith({
				slug: 'electric-guitars',
			});
			expect(result?.slug).toBe('electric-guitars');
		});

		it('should return null if not found by slug', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug('missing-slug');

			expect(result).toBeNull();
		});
	});

	describe('findByCategoryId', () => {
		it('should return empty array for invalid categoryId', async () => {
			const result = await repository.findByCategoryId('invalid-id');
			expect(result).toEqual([]);
		});

		it('should return subcategories for valid categoryId', async () => {
			const exec = vi.fn().mockResolvedValue([mockSubcategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockSubcategoryModel.find.mockReturnValue({ sort });

			const result =
				await repository.findByCategoryId(mockValidCategoryId);

			expect(MockSubcategoryModel.find).toHaveBeenCalledWith({
				categoryId: new Types.ObjectId(mockValidCategoryId),
			});
			expect(result).toHaveLength(1);
		});

		it('should filter by activeOnly when true', async () => {
			const exec = vi.fn().mockResolvedValue([mockSubcategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockSubcategoryModel.find.mockReturnValue({ sort });

			const result = await repository.findByCategoryId(
				mockValidCategoryId,
				true,
			);

			expect(MockSubcategoryModel.find).toHaveBeenCalledWith({
				categoryId: new Types.ObjectId(mockValidCategoryId),
				isActive: true,
			});
			expect(result).toHaveLength(1);
		});
	});

	describe('update', () => {
		it('should return null for invalid id', async () => {
			const result = await repository.update('bad-id', { name: 'New' });
			expect(result).toBeNull();
		});

		it('should update subcategory with new categoryId', async () => {
			const newCategoryId = new Types.ObjectId().toString();
			const updatedDoc = {
				...mockSubcategoryDoc,
				categoryId: new Types.ObjectId(newCategoryId),
			};
			const exec = vi.fn().mockResolvedValue(updatedDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidSubcategoryId, {
				categoryId: newCategoryId,
			});

			expect(result?.categoryId).toBe(newCategoryId);
		});

		it('should return null if subcategory not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockSubcategoryModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidSubcategoryId, {
				name: 'New',
			});

			expect(result).toBeNull();
		});
	});

	describe('delete', () => {
		it('should return false for invalid id', async () => {
			const result = await repository.delete('bad-id');
			expect(result).toBe(false);
		});

		it('should return true when delete succeeds', async () => {
			const exec = vi.fn().mockResolvedValue(mockSubcategoryDoc);
			MockSubcategoryModel.findByIdAndDelete.mockReturnValue({ exec });

			const result = await repository.delete(mockValidSubcategoryId);

			expect(result).toBe(true);
		});

		it('should return false when document not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			MockSubcategoryModel.findByIdAndDelete.mockReturnValue({ exec });

			const result = await repository.delete(mockValidSubcategoryId);

			expect(result).toBe(false);
		});
	});

	describe('countByCategoryId', () => {
		it('should return 0 for invalid categoryId', async () => {
			const result = await repository.countByCategoryId('invalid');
			expect(result).toBe(0);
		});

		it('should count subcategories for valid categoryId', async () => {
			const exec = vi.fn().mockResolvedValue(3);
			MockSubcategoryModel.countDocuments.mockReturnValue({ exec });

			const result =
				await repository.countByCategoryId(mockValidCategoryId);

			expect(result).toBe(3);
		});
	});

	describe('existsBySlug', () => {
		it('should check slug existence', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockSubcategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsBySlug('electric-guitars');

			expect(result).toBe(true);
		});

		it('should check slug existence excluding id', async () => {
			const exec = vi.fn().mockResolvedValue(0);
			MockSubcategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsBySlug(
				'electric-guitars',
				mockValidSubcategoryId,
			);

			expect(result).toBe(false);
		});
	});

	describe('existsById', () => {
		it('should return false for invalid id', async () => {
			const result = await repository.existsById('invalid');
			expect(result).toBe(false);
		});

		it('should return true when found', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockSubcategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsById(mockValidSubcategoryId);

			expect(result).toBe(true);
		});
	});
});
