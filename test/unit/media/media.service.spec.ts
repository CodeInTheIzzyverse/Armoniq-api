import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { MediaService } from '../../../src/services/media.service';
import { CloudinaryService } from '../../../src/integrations/cloudinary/cloudinary.service';
import { UserRole } from '../../../src/enums/user-role.enum';
import { MediaFolder } from '../../../src/dto/media';

describe('MediaService', () => {
	let service: MediaService;

	const mockSignature = {
		signature: 'test-signature',
		timestamp: 1733000000,
		apiKey: 'test-api-key',
		cloudName: 'armoniq',
		folder: 'armoniq/products',
		uploadUrl: 'https://api.cloudinary.com/v1_1/armoniq/image/upload',
	};

	const mockCloudinaryService = {
		isConfigured: vi.fn(),
		createUploadSignature: vi.fn(),
		deleteMedia: vi.fn(),
		deleteManyMedia: vi.fn(),
		getMediaDetails: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				MediaService,
				{
					provide: CloudinaryService,
					useValue: mockCloudinaryService,
				},
			],
		}).compile();

		service = module.get<MediaService>(MediaService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('isConfigured', () => {
		it('should delegate to CloudinaryService', () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);
			expect(service.isConfigured()).toBe(true);

			mockCloudinaryService.isConfigured.mockReturnValue(false);
			expect(service.isConfigured()).toBe(false);
		});
	});

	describe('generateUploadSignature', () => {
		it('should generate signature for admin user on any folder', () => {
			mockCloudinaryService.createUploadSignature.mockReturnValue(
				mockSignature,
			);

			const result = service.generateUploadSignature(
				{
					folder: MediaFolder.PRODUCTS,
					customPublicId: 'fender-strat',
				},
				UserRole.ADMIN,
			);

			expect(result).toEqual(mockSignature);
			expect(
				mockCloudinaryService.createUploadSignature,
			).toHaveBeenCalledWith({
				folder: MediaFolder.PRODUCTS,
				customPublicId: 'fender-strat',
				transformation: undefined,
				tags: undefined,
			});
		});

		it('should allow customer to generate signature for users folder', () => {
			mockCloudinaryService.createUploadSignature.mockReturnValue({
				...mockSignature,
				folder: 'armoniq/users',
			});

			const result = service.generateUploadSignature(
				{ folder: MediaFolder.USERS },
				UserRole.CLIENT,
			);

			expect(result.folder).toBe('armoniq/users');
		});

		it('should throw ForbiddenException if customer requests non-user folder', () => {
			expect(() =>
				service.generateUploadSignature(
					{ folder: MediaFolder.PRODUCTS },
					UserRole.CLIENT,
				),
			).toThrow(ForbiddenException);

			expect(() =>
				service.generateUploadSignature(
					{ folder: MediaFolder.BANNERS },
					UserRole.CLIENT,
				),
			).toThrow(ForbiddenException);
		});
	});

	describe('deleteMedia', () => {
		it('should return success message when status is ok', async () => {
			mockCloudinaryService.deleteMedia.mockResolvedValue({
				result: 'ok',
			});

			const result = await service.deleteMedia('armoniq/products/fender');

			expect(result.result).toBe('ok');
			expect(result.message).toContain('deleted successfully');
			expect(result.publicId).toBe('armoniq/products/fender');
		});

		it('should return status message when status is not ok', async () => {
			mockCloudinaryService.deleteMedia.mockResolvedValue({
				result: 'not found',
			});

			const result = await service.deleteMedia(
				'armoniq/products/missing',
			);

			expect(result.result).toBe('not found');
			expect(result.message).toContain('not found');
		});
	});

	describe('deleteManyMedia and getMediaDetails', () => {
		it('should delegate deleteManyMedia to CloudinaryService', async () => {
			const mockBatch = { 'id-1': 'deleted', 'id-2': 'deleted' };
			mockCloudinaryService.deleteManyMedia.mockResolvedValue(mockBatch);

			const result = await service.deleteManyMedia(['id-1', 'id-2']);
			expect(result).toEqual(mockBatch);
		});

		it('should delegate getMediaDetails to CloudinaryService', async () => {
			const mockMeta = {
				publicId: 'armoniq/products/fender',
				url: 'https://example.com/fender.jpg',
			};
			mockCloudinaryService.getMediaDetails.mockResolvedValue(mockMeta);

			const result = await service.getMediaDetails(
				'armoniq/products/fender',
			);
			expect(result).toEqual(mockMeta);
		});
	});

	describe('cleanupProductImages', () => {
		it('should do nothing if images array is empty or not configured', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(false);
			await service.cleanupProductImages([{ publicId: 'img-1' }]);
			expect(
				mockCloudinaryService.deleteManyMedia,
			).not.toHaveBeenCalled();

			mockCloudinaryService.isConfigured.mockReturnValue(true);
			await service.cleanupProductImages([]);
			expect(
				mockCloudinaryService.deleteManyMedia,
			).not.toHaveBeenCalled();
		});

		it('should call deleteManyMedia with image publicIds', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);
			mockCloudinaryService.deleteManyMedia.mockResolvedValue({
				'p-1': 'deleted',
			});

			await service.cleanupProductImages([
				{ publicId: 'p-1' },
				{ publicId: '' },
			]);

			expect(mockCloudinaryService.deleteManyMedia).toHaveBeenCalledWith([
				'p-1',
			]);
		});

		it('should catch error and not throw when deleteManyMedia fails', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);
			mockCloudinaryService.deleteManyMedia.mockRejectedValue(
				new Error('Cloudinary timeout'),
			);

			await expect(
				service.cleanupProductImages([{ publicId: 'p-1' }]),
			).resolves.not.toThrow();
		});
	});

	describe('cleanupOrphanedProductImages', () => {
		it('should do nothing if oldImages is empty or not configured', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(false);
			await service.cleanupOrphanedProductImages(
				[{ publicId: 'old-1' }],
				[],
			);
			expect(
				mockCloudinaryService.deleteManyMedia,
			).not.toHaveBeenCalled();

			mockCloudinaryService.isConfigured.mockReturnValue(true);
			await service.cleanupOrphanedProductImages([], []);
			expect(
				mockCloudinaryService.deleteManyMedia,
			).not.toHaveBeenCalled();
		});

		it('should delete images that were removed in newImages', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);
			mockCloudinaryService.deleteManyMedia.mockResolvedValue({});

			const oldImages = [
				{ publicId: 'keep-1' },
				{ publicId: 'remove-1' },
				{ publicId: 'remove-2' },
			];
			const newImages = [{ publicId: 'keep-1' }, { publicId: 'new-1' }];

			await service.cleanupOrphanedProductImages(oldImages, newImages);

			expect(mockCloudinaryService.deleteManyMedia).toHaveBeenCalledWith([
				'remove-1',
				'remove-2',
			]);
		});

		it('should do nothing if no images were removed', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);

			const oldImages = [{ publicId: 'keep-1' }];
			const newImages = [{ publicId: 'keep-1' }, { publicId: 'added-1' }];

			await service.cleanupOrphanedProductImages(oldImages, newImages);

			expect(
				mockCloudinaryService.deleteManyMedia,
			).not.toHaveBeenCalled();
		});

		it('should not throw if cleanup fails', async () => {
			mockCloudinaryService.isConfigured.mockReturnValue(true);
			mockCloudinaryService.deleteManyMedia.mockRejectedValue(
				new Error('Network error'),
			);

			await expect(
				service.cleanupOrphanedProductImages(
					[{ publicId: 'remove-1' }],
					[],
				),
			).resolves.not.toThrow();
		});
	});
});
