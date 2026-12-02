import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MediaController } from '../../../src/controllers/media.controller';
import { MediaService } from '../../../src/services/media.service';
import { UserRole } from '../../../src/enums/user-role.enum';
import { DeleteMediaDto, MediaFolder } from '../../../src/dto/media';

describe('MediaController', () => {
	let controller: MediaController;

	const mockSignature = {
		signature: 'mock-sig',
		timestamp: 1733000000,
		apiKey: 'key',
		cloudName: 'cloud',
		folder: 'armoniq/products',
		uploadUrl: 'https://api.cloudinary.com/v1_1/cloud/image/upload',
	};

	const mockMediaService = {
		generateUploadSignature: vi.fn(),
		getMediaDetails: vi.fn(),
		deleteMedia: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			controllers: [MediaController],
			providers: [
				{
					provide: MediaService,
					useValue: mockMediaService,
				},
			],
		}).compile();

		controller = module.get<MediaController>(MediaController);
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	describe('generateSignature', () => {
		it('should call mediaService.generateUploadSignature with dto and user role', () => {
			mockMediaService.generateUploadSignature.mockReturnValue(
				mockSignature,
			);

			const dto = { folder: MediaFolder.PRODUCTS };
			const user = { id: 'user-1', role: UserRole.ADMIN };

			const result = controller.generateSignature(dto, user);

			expect(
				mockMediaService.generateUploadSignature,
			).toHaveBeenCalledWith(dto, UserRole.ADMIN);
			expect(result).toEqual(mockSignature);
		});
	});

	describe('getMediaDetails', () => {
		it('should throw BadRequestException if publicId is empty', async () => {
			await expect(controller.getMediaDetails('')).rejects.toThrow(
				BadRequestException,
			);
			await expect(controller.getMediaDetails('   ')).rejects.toThrow(
				BadRequestException,
			);
		});

		it('should retrieve media details for valid publicId', async () => {
			const mockDetails = {
				publicId: 'armoniq/products/strat',
				url: 'https://example.com/strat.jpg',
			};
			mockMediaService.getMediaDetails.mockResolvedValue(mockDetails);

			const result = await controller.getMediaDetails(
				'armoniq/products/strat',
			);

			expect(mockMediaService.getMediaDetails).toHaveBeenCalledWith(
				'armoniq/products/strat',
			);
			expect(result).toEqual(mockDetails);
		});
	});

	describe('deleteMedia', () => {
		it('should throw BadRequestException if publicId is missing from both query and body', async () => {
			await expect(
				controller.deleteMedia(undefined, undefined),
			).rejects.toThrow(BadRequestException);
			await expect(
				controller.deleteMedia('  ', { publicId: '  ' }),
			).rejects.toThrow(BadRequestException);
		});

		it('should delete media using query parameter', async () => {
			const response = {
				message: 'Media asset deleted successfully',
				publicId: 'armoniq/products/fender',
				result: 'ok',
			};
			mockMediaService.deleteMedia.mockResolvedValue(response);

			const result = await controller.deleteMedia(
				'armoniq/products/fender',
			);

			expect(mockMediaService.deleteMedia).toHaveBeenCalledWith(
				'armoniq/products/fender',
			);
			expect(result).toEqual(response);
		});

		it('should delete media using request body when query is absent', async () => {
			const response = {
				message: 'Media asset deleted successfully',
				publicId: 'armoniq/products/gibson',
				result: 'ok',
			};
			mockMediaService.deleteMedia.mockResolvedValue(response);

			const result = await controller.deleteMedia(undefined, {
				publicId: 'armoniq/products/gibson',
			});

			expect(mockMediaService.deleteMedia).toHaveBeenCalledWith(
				'armoniq/products/gibson',
			);
			expect(result).toEqual(response);
		});

		it('allows an empty DeleteMediaDto body when publicId is supplied as a query param', async () => {
			const dto = plainToInstance(DeleteMediaDto, {});
			const errors = await validate(dto);
			expect(errors).toHaveLength(0);
		});
	});
});
