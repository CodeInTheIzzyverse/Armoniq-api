import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { BannersService } from '../../../src/services/banners.service';
import { BannerRepository } from '../../../src/repositories/banner.repository';
import { BannerModel } from '../../../src/models/banner.model';

describe('BannersService', () => {
	let service: BannersService;
	let mockBannerRepository: {
		create: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		findAll: ReturnType<typeof vi.fn>;
		findActive: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
	};

	const mockBanner: BannerModel = {
		id: 'banner-123',
		title: 'Winter Blowout',
		description: 'Massive clearance discounts',
		image: 'https://banner.jpg',
		link: '/clearance',
		position: 2,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockBannerRepository = {
			create: vi.fn().mockResolvedValue(mockBanner),
			findById: vi.fn(),
			findAll: vi.fn(),
			findActive: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
		};

		service = new BannersService(
			mockBannerRepository as unknown as BannerRepository,
		);
	});

	describe('createBanner', () => {
		it('should create and return banner response dto', async () => {
			const result = await service.createBanner({
				title: 'Winter Blowout',
				image: 'https://banner.jpg',
				position: 2,
				startAt: '2026-12-01T00:00:00.000Z',
				endAt: '2026-12-31T23:59:59.000Z',
			});

			expect(mockBannerRepository.create).toHaveBeenCalled();
			expect(result.id).toBe('banner-123');
			expect(result.title).toBe('Winter Blowout');
		});
	});

	describe('getBanners', () => {
		it('should return paginated banner response', async () => {
			mockBannerRepository.findAll.mockResolvedValue({
				items: [mockBanner],
				total: 1,
			});

			const result = await service.getBanners({ page: 1, limit: 10 });
			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
		});
	});

	describe('getActiveBanners', () => {
		it('should return active banners list', async () => {
			mockBannerRepository.findActive.mockResolvedValue([mockBanner]);

			const result = await service.getActiveBanners();
			expect(result).toHaveLength(1);
			expect(result[0].id).toBe('banner-123');
		});
	});

	describe('getBannerById', () => {
		it('should return banner if found', async () => {
			mockBannerRepository.findById.mockResolvedValue(mockBanner);

			const result = await service.getBannerById('banner-123');
			expect(result.id).toBe('banner-123');
		});

		it('should throw NotFoundException if banner not found', async () => {
			mockBannerRepository.findById.mockResolvedValue(null);

			await expect(service.getBannerById('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('updateBanner', () => {
		it('should update and return banner', async () => {
			mockBannerRepository.findById.mockResolvedValue(mockBanner);
			mockBannerRepository.update.mockResolvedValue({
				...mockBanner,
				title: 'Updated Title',
			});

			const result = await service.updateBanner('banner-123', {
				title: 'Updated Title',
			});

			expect(result.title).toBe('Updated Title');
		});

		it('should throw NotFoundException if banner to update does not exist', async () => {
			mockBannerRepository.findById.mockResolvedValue(null);

			await expect(
				service.updateBanner('bad-id', { title: 'Test' }),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('deleteBanner', () => {
		it('should delete banner if found', async () => {
			mockBannerRepository.findById.mockResolvedValue(mockBanner);
			mockBannerRepository.delete.mockResolvedValue(true);

			await expect(
				service.deleteBanner('banner-123'),
			).resolves.toBeUndefined();
			expect(mockBannerRepository.delete).toHaveBeenCalledWith(
				'banner-123',
			);
		});

		it('should throw NotFoundException if banner to delete not found', async () => {
			mockBannerRepository.findById.mockResolvedValue(null);

			await expect(service.deleteBanner('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});
});
