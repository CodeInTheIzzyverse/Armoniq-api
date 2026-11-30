import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { BannerRepository } from '../../../src/repositories/banner.repository';
import { Banner } from '../../../src/database/schemas/banner.schema';

describe('BannerRepository', () => {
	let repository: BannerRepository;

	const mockBannerId = new Types.ObjectId().toString();

	const mockBannerDoc = {
		_id: mockBannerId,
		title: 'Summer Sale',
		description: 'Save big on guitars',
		image: 'https://banner.jpg',
		link: '/sales',
		position: 1,
		isActive: true,
		startAt: new Date('2026-06-01'),
		endAt: new Date('2026-08-31'),
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	let mockExec: ReturnType<typeof vi.fn>;
	let mockLean: ReturnType<typeof vi.fn>;
	let mockSkip: ReturnType<typeof vi.fn>;
	let mockLimit: ReturnType<typeof vi.fn>;
	let mockSort: ReturnType<typeof vi.fn>;

	class MockBannerModel {
		static find = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockBannerDoc,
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

		MockBannerModel.find.mockReturnValue({ sort: mockSort });
		MockBannerModel.findById.mockReturnValue({ lean: mockLean });
		MockBannerModel.findByIdAndUpdate.mockReturnValue({ lean: mockLean });
		MockBannerModel.findByIdAndDelete.mockReturnValue({ exec: mockExec });
		MockBannerModel.countDocuments.mockReturnValue({ exec: mockExec });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				BannerRepository,
				{
					provide: getModelToken(Banner.name),
					useValue: MockBannerModel,
				},
			],
		}).compile();

		repository = module.get<BannerRepository>(BannerRepository);
	});

	describe('create', () => {
		it('should create and return a banner', async () => {
			const result = await repository.create({
				title: 'Summer Sale',
				image: 'https://banner.jpg',
				position: 1,
				isActive: true,
			});

			expect(result.id).toBe(mockBannerId);
			expect(result.title).toBe('Summer Sale');
		});
	});

	describe('findById', () => {
		it('should return null if ID is invalid', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return banner model if found', async () => {
			mockExec.mockResolvedValue(mockBannerDoc);
			const result = await repository.findById(mockBannerId);
			expect(result?.title).toBe('Summer Sale');
		});

		it('should return null if not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findById(mockBannerId);
			expect(result).toBeNull();
		});
	});

	describe('findAll', () => {
		it('should return paginated banners', async () => {
			mockExec
				.mockResolvedValueOnce([mockBannerDoc])
				.mockResolvedValueOnce(1);

			const result = await repository.findAll({ isActive: true }, 1, 10);
			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});
	});

	describe('findActive', () => {
		it('should return active banners within valid date window', async () => {
			mockExec.mockResolvedValue([mockBannerDoc]);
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

		it('should update and return updated banner', async () => {
			mockExec.mockResolvedValue({
				...mockBannerDoc,
				title: 'Updated Sale',
			});
			const result = await repository.update(mockBannerId, {
				title: 'Updated Sale',
			});
			expect(result?.title).toBe('Updated Sale');
		});

		it('should return null if not found during update', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.update(mockBannerId, {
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
			mockExec.mockResolvedValue(mockBannerDoc);
			const result = await repository.delete(mockBannerId);
			expect(result).toBe(true);
		});

		it('should return false if document was not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.delete(mockBannerId);
			expect(result).toBe(false);
		});
	});
});
