import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { CloudinaryService } from '../../../src/integrations/cloudinary/cloudinary.service';
import { MediaFolder } from '../../../src/dto/media';
import { v2 as cloudinary } from 'cloudinary';

vi.mock('cloudinary', () => {
	const mockCloudinary = {
		config: vi.fn(),
		utils: {
			api_sign_request: vi.fn().mockReturnValue('mock-signature-hash'),
		},
		uploader: {
			destroy: vi.fn(),
			upload: vi.fn(),
			upload_stream: vi.fn(),
		},
		api: {
			resource: vi.fn(),
			delete_resources: vi.fn(),
		},
	};
	return {
		v2: mockCloudinary,
		default: { v2: mockCloudinary },
	};
});

describe('CloudinaryService', () => {
	let service: CloudinaryService;

	const mockConfig = {
		cloudName: 'test-cloud',
		apiKey: 'test-api-key',
		apiSecret: 'test-api-secret',
	};

	const mockConfigService = {
		get: vi.fn().mockImplementation((key: string) => {
			if (key === 'cloudinary') {
				return mockConfig;
			}
			return null;
		}),
	};

	beforeEach(async () => {
		vi.clearAllMocks();
		mockConfigService.get.mockReturnValue(mockConfig);

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CloudinaryService,
				{
					provide: ConfigService,
					useValue: mockConfigService,
				},
			],
		}).compile();

		service = module.get<CloudinaryService>(CloudinaryService);
		service.onModuleInit();
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('initialization & configuration', () => {
		it('should configure cloudinary when credentials are present', () => {
			expect(service.isConfigured()).toBe(true);
			expect(service.getCloudName()).toBe('test-cloud');
			expect(service.getApiKey()).toBe('test-api-key');
			expect(cloudinary.config).toHaveBeenCalledWith({
				cloud_name: 'test-cloud',
				api_key: 'test-api-key',
				api_secret: 'test-api-secret',
				secure: true,
			});
		});

		it('should handle unconfigured state gracefully', async () => {
			mockConfigService.get.mockReturnValue({
				cloudName: '',
				apiKey: '',
				apiSecret: '',
			});

			const module: TestingModule = await Test.createTestingModule({
				providers: [
					CloudinaryService,
					{
						provide: ConfigService,
						useValue: mockConfigService,
					},
				],
			}).compile();

			const unconfiguredService =
				module.get<CloudinaryService>(CloudinaryService);
			unconfiguredService.onModuleInit();

			expect(unconfiguredService.isConfigured()).toBe(false);

			expect(() => unconfiguredService.createUploadSignature()).toThrow(
				ServiceUnavailableException,
			);
		});
	});

	describe('createUploadSignature', () => {
		it('should create valid signed parameters with default folder', () => {
			const result = service.createUploadSignature();

			expect(result.cloudName).toBe('test-cloud');
			expect(result.apiKey).toBe('test-api-key');
			expect(result.folder).toBe('armoniq/products');
			expect(result.signature).toBe('mock-signature-hash');
			expect(result.uploadUrl).toBe(
				'https://api.cloudinary.com/v1_1/test-cloud/image/upload',
			);
			expect(typeof result.timestamp).toBe('number');
		});

		it('should include custom public ID, transformation, and tags when provided', () => {
			const result = service.createUploadSignature({
				folder: MediaFolder.BANNERS,
				customPublicId: 'summer-sale-hero',
				transformation: 'w_1920,c_fill',
				tags: 'marketing,summer',
			});

			expect(result.folder).toBe('armoniq/banners');
			expect(result.publicId).toBe('summer-sale-hero');
			expect(result.transformation).toBe('w_1920,c_fill');
			expect(result.tags).toBe('marketing,summer');
			expect(cloudinary.utils.api_sign_request).toHaveBeenCalledWith(
				expect.objectContaining({
					folder: 'armoniq/banners',
					public_id: 'summer-sale-hero',
					transformation: 'w_1920,c_fill',
					tags: 'marketing,summer',
				}),
				'test-api-secret',
			);
		});
	});

	describe('deleteMedia', () => {
		it('should return "not found" if publicId is empty or whitespace', async () => {
			const result = await service.deleteMedia('   ');
			expect(result.result).toBe('not found');
			expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
		});

		it('should delete asset and return ok status', async () => {
			vi.mocked(cloudinary.uploader.destroy).mockResolvedValueOnce({
				result: 'ok',
			});

			const result = await service.deleteMedia(
				'armoniq/products/guitar-1',
			);

			expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(
				'armoniq/products/guitar-1',
				{ invalidate: true },
			);
			expect(result.result).toBe('ok');
		});

		it('should throw and log if destroy fails', async () => {
			vi.mocked(cloudinary.uploader.destroy).mockRejectedValueOnce(
				new Error('Cloudinary network timeout'),
			);

			await expect(
				service.deleteMedia('armoniq/products/bad-id'),
			).rejects.toThrow('Cloudinary network timeout');
		});
	});

	describe('deleteManyMedia', () => {
		it('should return empty object if publicIds array is empty', async () => {
			const result = await service.deleteManyMedia([]);
			expect(result).toEqual({});
			expect(cloudinary.api.delete_resources).not.toHaveBeenCalled();
		});

		it('should call delete_resources with filtered non-empty ids', async () => {
			vi.mocked(cloudinary.api.delete_resources).mockResolvedValueOnce({
				deleted: { 'armoniq/p1': 'deleted', 'armoniq/p2': 'deleted' },
			});

			const result = await service.deleteManyMedia([
				'armoniq/p1',
				'  ',
				'armoniq/p2',
			]);

			expect(cloudinary.api.delete_resources).toHaveBeenCalledWith(
				['armoniq/p1', 'armoniq/p2'],
				{ invalidate: true },
			);
			expect(result['armoniq/p1']).toBe('deleted');
		});

		it('should rethrow error if batch deletion fails', async () => {
			vi.mocked(cloudinary.api.delete_resources).mockRejectedValueOnce(
				new Error('API error'),
			);

			await expect(service.deleteManyMedia(['id-1'])).rejects.toThrow(
				'API error',
			);
		});
	});

	describe('getMediaDetails', () => {
		it('should throw NotFoundException if publicId is empty', async () => {
			await expect(service.getMediaDetails('')).rejects.toThrow(
				NotFoundException,
			);
		});

		it('should return mapped metadata when asset exists', async () => {
			vi.mocked(cloudinary.api.resource).mockResolvedValueOnce({
				public_id: 'armoniq/products/fender',
				url: 'http://res.cloudinary.com/armoniq/fender.jpg',
				secure_url: 'https://res.cloudinary.com/armoniq/fender.jpg',
				format: 'jpg',
				width: 1200,
				height: 800,
				bytes: 98000,
				resource_type: 'image',
				created_at: '2026-11-30T12:00:00Z',
			});

			const result = await service.getMediaDetails(
				'armoniq/products/fender',
			);

			expect(result.publicId).toBe('armoniq/products/fender');
			expect(result.format).toBe('jpg');
			expect(result.width).toBe(1200);
			expect(result.height).toBe(800);
		});

		it('should throw NotFoundException when asset is not found (404)', async () => {
			vi.mocked(cloudinary.api.resource).mockRejectedValueOnce({
				http_code: 404,
				message: 'Resource not found',
			});

			await expect(
				service.getMediaDetails('armoniq/products/missing'),
			).rejects.toThrow(NotFoundException);
		});

		it('should rethrow non-404 errors', async () => {
			vi.mocked(cloudinary.api.resource).mockRejectedValueOnce(
				new Error('Server error'),
			);

			await expect(
				service.getMediaDetails('armoniq/products/bad'),
			).rejects.toThrow('Server error');
		});
	});

	describe('uploadFile', () => {
		it('should call cloudinary.uploader.upload with resolved folder', async () => {
			const mockUploadRes = {
				public_id: 'armoniq/products/test',
				secure_url: 'https://res.cloudinary.com/test.jpg',
			} as unknown as ReturnType<typeof cloudinary.uploader.upload>;
			vi.mocked(cloudinary.uploader.upload).mockReturnValue(
				mockUploadRes,
			);

			const result = await service.uploadFile('path/to/img.png', {
				folder: MediaFolder.SLIDES,
			});

			expect(cloudinary.uploader.upload).toHaveBeenCalledWith(
				'path/to/img.png',
				{
					folder: 'armoniq/slides',
				},
			);
			expect(result).toEqual(mockUploadRes);
		});
	});

	describe('uploadStream', () => {
		it('should successfully upload buffer via upload_stream', async () => {
			const mockUploadRes = {
				public_id: 'armoniq/branding/logo',
				secure_url: 'https://res.cloudinary.com/logo.png',
			};

			vi.mocked(cloudinary.uploader.upload_stream).mockImplementation(
				(
					_options: unknown,
					callback?: (error: Error | null, result: unknown) => void,
				) => {
					return {
						end: () => {
							if (callback) {
								callback(null, mockUploadRes);
							}
						},
					} as unknown as ReturnType<
						typeof cloudinary.uploader.upload_stream
					>;
				},
			);

			const buffer = Buffer.from('image-binary-data');
			const result = await service.uploadStream(buffer, {
				folder: MediaFolder.BRANDING,
			});

			expect(result).toEqual(mockUploadRes);
		});

		it('should reject when upload_stream reports an error', async () => {
			vi.mocked(cloudinary.uploader.upload_stream).mockImplementation(
				(
					_options: unknown,
					callback?: (error: Error | null, result: unknown) => void,
				) => {
					return {
						end: () => {
							if (callback) {
								callback(
									new Error('Stream upload error'),
									null,
								);
							}
						},
					} as unknown as ReturnType<
						typeof cloudinary.uploader.upload_stream
					>;
				},
			);

			const buffer = Buffer.from('bad-data');
			await expect(service.uploadStream(buffer)).rejects.toThrow(
				'Stream upload error',
			);
		});
	});
});
