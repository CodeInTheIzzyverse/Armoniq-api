import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BannersController } from '../../../src/controllers/banners.controller';
import { BannersService } from '../../../src/services/banners.service';
import { BannerResponseDto } from '../../../src/dto/banners';

describe('BannersController', () => {
	let controller: BannersController;
	let mockBannersService: {
		createBanner: ReturnType<typeof vi.fn>;
		getBanners: ReturnType<typeof vi.fn>;
		getActiveBanners: ReturnType<typeof vi.fn>;
		getBannerById: ReturnType<typeof vi.fn>;
		updateBanner: ReturnType<typeof vi.fn>;
		deleteBanner: ReturnType<typeof vi.fn>;
	};

	const mockBannerResponse: BannerResponseDto = {
		id: 'banner-123',
		title: 'Summer Sale',
		image: 'https://banner.jpg',
		position: 1,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockBannersService = {
			createBanner: vi.fn().mockResolvedValue(mockBannerResponse),
			getBanners: vi.fn().mockResolvedValue({
				data: [mockBannerResponse],
				meta: { total: 1, page: 1, limit: 10, pages: 1 },
			}),
			getActiveBanners: vi.fn().mockResolvedValue([mockBannerResponse]),
			getBannerById: vi.fn().mockResolvedValue(mockBannerResponse),
			updateBanner: vi.fn().mockResolvedValue(mockBannerResponse),
			deleteBanner: vi.fn().mockResolvedValue(undefined),
		};

		controller = new BannersController(
			mockBannersService as unknown as BannersService,
		);
	});

	describe('getBanners', () => {
		it('should return paginated banners', async () => {
			const result = await controller.getBanners({ page: 1, limit: 10 });
			expect(result.data).toHaveLength(1);
			expect(mockBannersService.getBanners).toHaveBeenCalledWith({
				page: 1,
				limit: 10,
			});
		});
	});

	describe('getActiveBanners', () => {
		it('should return active banners', async () => {
			const result = await controller.getActiveBanners();
			expect(result).toHaveLength(1);
			expect(mockBannersService.getActiveBanners).toHaveBeenCalled();
		});
	});

	describe('getBannerById', () => {
		it('should return banner by ID', async () => {
			const result = await controller.getBannerById('banner-123');
			expect(result).toBe(mockBannerResponse);
			expect(mockBannersService.getBannerById).toHaveBeenCalledWith(
				'banner-123',
			);
		});
	});

	describe('createBanner', () => {
		it('should create banner and return result', async () => {
			const dto = {
				title: 'Summer Sale',
				image: 'https://banner.jpg',
			};
			const result = await controller.createBanner(dto);
			expect(result).toBe(mockBannerResponse);
			expect(mockBannersService.createBanner).toHaveBeenCalledWith(dto);
		});
	});

	describe('updateBanner', () => {
		it('should update banner and return result', async () => {
			const dto = { title: 'Updated' };
			const result = await controller.updateBanner('banner-123', dto);
			expect(result).toBe(mockBannerResponse);
			expect(mockBannersService.updateBanner).toHaveBeenCalledWith(
				'banner-123',
				dto,
			);
		});
	});

	describe('deleteBanner', () => {
		it('should delete banner', async () => {
			await expect(
				controller.deleteBanner('banner-123'),
			).resolves.toBeUndefined();
			expect(mockBannersService.deleteBanner).toHaveBeenCalledWith(
				'banner-123',
			);
		});
	});
});
