import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { SlideRepository } from '../../../src/repositories/slide.repository';
import { Slide } from '../../../src/database/schemas/slide.schema';

describe('SlideRepository', () => {
	let repository: SlideRepository;

	const mockSlideId = new Types.ObjectId().toString();

	const mockSlideDoc = {
		_id: mockSlideId,
		title: 'Epic Guitars',
		description: 'Feel the electricity',
		image: 'https://slide.jpg',
		link: '/guitars',
		ctaText: 'Shop Guitars',
		ctaLink: '/guitars',
		order: 1,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	let mockExec: ReturnType<typeof vi.fn>;
	let mockLean: ReturnType<typeof vi.fn>;
	let mockSkip: ReturnType<typeof vi.fn>;
	let mockLimit: ReturnType<typeof vi.fn>;
	let mockSort: ReturnType<typeof vi.fn>;

	class MockSlideModel {
		static find = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockSlideDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		mockExec = vi.fn();
		mockLean = vi.fn().mockReturnValue({ exec: mockExec });
		mockLimit = vi.fn().mockReturnValue({ lean: mockLean });
		mockSkip = vi.fn().mockReturnValue({ limit: mockLimit });
		mockSort = vi.fn().mockReturnValue({
			skip: mockSkip,
			lean: mockLean,
		});

		MockSlideModel.find.mockReturnValue({ sort: mockSort });
		MockSlideModel.findById.mockReturnValue({ lean: mockLean });
		MockSlideModel.findByIdAndUpdate.mockReturnValue({ lean: mockLean });
		MockSlideModel.findByIdAndDelete.mockReturnValue({ exec: mockExec });
		MockSlideModel.countDocuments.mockReturnValue({ exec: mockExec });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				SlideRepository,
				{
					provide: getModelToken(Slide.name),
					useValue: MockSlideModel,
				},
			],
		}).compile();

		repository = module.get<SlideRepository>(SlideRepository);
	});

	describe('create', () => {
		it('should create and return a slide', async () => {
			const result = await repository.create({
				title: 'Epic Guitars',
				image: 'https://slide.jpg',
				order: 1,
				isActive: true,
			});

			expect(result.id).toBe(mockSlideId);
			expect(result.title).toBe('Epic Guitars');
		});
	});

	describe('findById', () => {
		it('should return null if ID is invalid', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return slide model if found', async () => {
			mockExec.mockResolvedValue(mockSlideDoc);
			const result = await repository.findById(mockSlideId);
			expect(result?.title).toBe('Epic Guitars');
		});

		it('should return null if not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findById(mockSlideId);
			expect(result).toBeNull();
		});
	});

	describe('findAll', () => {
		it('should return paginated slides', async () => {
			mockExec
				.mockResolvedValueOnce([mockSlideDoc])
				.mockResolvedValueOnce(1);

			const result = await repository.findAll({ isActive: true }, 1, 10);
			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});
	});

	describe('findActive', () => {
		it('should return active slides', async () => {
			mockExec.mockResolvedValue([mockSlideDoc]);
			const result = await repository.findActive();
			expect(result).toHaveLength(1);
		});
	});

	describe('update', () => {
		it('should return null if ID is invalid', async () => {
			const result = await repository.update('invalid-id', {
				title: 'New Title',
			});
			expect(result).toBeNull();
		});

		it('should update and return updated slide', async () => {
			mockExec.mockResolvedValue({
				...mockSlideDoc,
				title: 'Updated Guitars',
			});
			const result = await repository.update(mockSlideId, {
				title: 'Updated Guitars',
			});
			expect(result?.title).toBe('Updated Guitars');
		});

		it('should return null if not found during update', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.update(mockSlideId, {
				title: 'Non-existent',
			});
			expect(result).toBeNull();
		});
	});

	describe('delete', () => {
		it('should return false if ID is invalid', async () => {
			const result = await repository.delete('invalid-id');
			expect(result).toBe(false);
		});

		it('should return true if deleted successfully', async () => {
			mockExec.mockResolvedValue(mockSlideDoc);
			const result = await repository.delete(mockSlideId);
			expect(result).toBe(true);
		});

		it('should return false if document was not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.delete(mockSlideId);
			expect(result).toBe(false);
		});
	});
});
