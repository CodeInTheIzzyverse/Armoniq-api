import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { CategoryRepository } from '../../../src/repositories/category.repository';
import { Category } from '../../../src/database/schemas/category.schema';

describe('CategoryRepository', () => {
	let repository: CategoryRepository;

	const mockValidId = new Types.ObjectId().toString();
	const mockCategoryDoc = {
		_id: new Types.ObjectId(mockValidId),
		name: 'Guitars',
		slug: 'guitars',
		description: 'All guitars',
		image: 'https://example.com/guitar.jpg',
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockCategoryModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockCategoryDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CategoryRepository,
				{
					provide: getModelToken(Category.name),
					useValue: MockCategoryModel,
				},
			],
		}).compile();

		repository = module.get<CategoryRepository>(CategoryRepository);
	});

	it('should be defined', () => {
		expect(repository).toBeDefined();
	});

	describe('create', () => {
		it('should create and return mapped category model', async () => {
			const data = {
				name: 'Guitars',
				slug: 'guitars',
				description: 'All guitars',
				isActive: true,
			};

			const result = await repository.create(data);

			expect(result).toBeDefined();
			expect(result.name).toBe(data.name);
			expect(result.slug).toBe(data.slug);
			expect(result.id).toBe(mockValidId);
		});
	});

	describe('findAll', () => {
		it('should return all categories sorted by name', async () => {
			const exec = vi.fn().mockResolvedValue([mockCategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockCategoryModel.find.mockReturnValue({ sort });

			const result = await repository.findAll(false);

			expect(MockCategoryModel.find).toHaveBeenCalledWith({});
			expect(sort).toHaveBeenCalledWith({ name: 1 });
			expect(result).toHaveLength(1);
			expect(result[0].id).toBe(mockValidId);
		});

		it('should filter by active only when activeOnly is true', async () => {
			const exec = vi.fn().mockResolvedValue([mockCategoryDoc]);
			const lean = vi.fn().mockReturnValue({ exec });
			const sort = vi.fn().mockReturnValue({ lean });
			MockCategoryModel.find.mockReturnValue({ sort });

			const result = await repository.findAll(true);

			expect(MockCategoryModel.find).toHaveBeenCalledWith({
				isActive: true,
			});
			expect(result).toHaveLength(1);
		});
	});

	describe('findById', () => {
		it('should return null if id is not a valid ObjectId', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
			expect(MockCategoryModel.findById).not.toHaveBeenCalled();
		});

		it('should return mapped category if found', async () => {
			const exec = vi.fn().mockResolvedValue(mockCategoryDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidId);

			expect(MockCategoryModel.findById).toHaveBeenCalledWith(
				mockValidId,
			);
			expect(result).toBeDefined();
			expect(result?.id).toBe(mockValidId);
		});

		it('should return null if category is not found', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findById.mockReturnValue({ lean });

			const result = await repository.findById(mockValidId);

			expect(result).toBeNull();
		});
	});

	describe('findBySlug', () => {
		it('should find category by slug in lowercase', async () => {
			const exec = vi.fn().mockResolvedValue(mockCategoryDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug('Guitars');

			expect(MockCategoryModel.findOne).toHaveBeenCalledWith({
				slug: 'guitars',
			});
			expect(result?.slug).toBe('guitars');
		});

		it('should return null if category not found by slug', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findOne.mockReturnValue({ lean });

			const result = await repository.findBySlug('non-existent');

			expect(result).toBeNull();
		});
	});

	describe('update', () => {
		it('should return null if id is invalid', async () => {
			const result = await repository.update('invalid-id', {
				name: 'New Name',
			});
			expect(result).toBeNull();
		});

		it('should update and return mapped category', async () => {
			const updatedDoc = { ...mockCategoryDoc, name: 'Acoustic Guitars' };
			const exec = vi.fn().mockResolvedValue(updatedDoc);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidId, {
				name: 'Acoustic Guitars',
			});

			expect(MockCategoryModel.findByIdAndUpdate).toHaveBeenCalledWith(
				mockValidId,
				{ $set: { name: 'Acoustic Guitars' } },
				{ returnDocument: 'after' },
			);
			expect(result?.name).toBe('Acoustic Guitars');
		});

		it('should return null if category not found to update', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			const lean = vi.fn().mockReturnValue({ exec });
			MockCategoryModel.findByIdAndUpdate.mockReturnValue({ lean });

			const result = await repository.update(mockValidId, {
				name: 'New Name',
			});

			expect(result).toBeNull();
		});
	});

	describe('delete', () => {
		it('should return false if id is invalid', async () => {
			const result = await repository.delete('invalid-id');
			expect(result).toBe(false);
		});

		it('should return true if deleted successfully', async () => {
			const exec = vi.fn().mockResolvedValue(mockCategoryDoc);
			MockCategoryModel.findByIdAndDelete.mockReturnValue({ exec });

			const result = await repository.delete(mockValidId);

			expect(MockCategoryModel.findByIdAndDelete).toHaveBeenCalledWith(
				mockValidId,
			);
			expect(result).toBe(true);
		});

		it('should return false if document was not found to delete', async () => {
			const exec = vi.fn().mockResolvedValue(null);
			MockCategoryModel.findByIdAndDelete.mockReturnValue({ exec });

			const result = await repository.delete(mockValidId);

			expect(result).toBe(false);
		});
	});

	describe('existsBySlug', () => {
		it('should check slug existence without excludeId', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockCategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsBySlug('guitars');

			expect(MockCategoryModel.countDocuments).toHaveBeenCalledWith({
				slug: 'guitars',
			});
			expect(result).toBe(true);
		});

		it('should check slug existence with excludeId', async () => {
			const exec = vi.fn().mockResolvedValue(0);
			MockCategoryModel.countDocuments.mockReturnValue({ exec });

			const otherId = new Types.ObjectId().toString();
			const result = await repository.existsBySlug('guitars', otherId);

			expect(MockCategoryModel.countDocuments).toHaveBeenCalledWith({
				slug: 'guitars',
				_id: { $ne: new Types.ObjectId(otherId) },
			});
			expect(result).toBe(false);
		});
	});

	describe('existsById', () => {
		it('should return false for invalid id', async () => {
			const result = await repository.existsById('invalid-id');
			expect(result).toBe(false);
		});

		it('should return true when count > 0', async () => {
			const exec = vi.fn().mockResolvedValue(1);
			MockCategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsById(mockValidId);

			expect(result).toBe(true);
		});

		it('should return false when count === 0', async () => {
			const exec = vi.fn().mockResolvedValue(0);
			MockCategoryModel.countDocuments.mockReturnValue({ exec });

			const result = await repository.existsById(mockValidId);

			expect(result).toBe(false);
		});
	});
});
