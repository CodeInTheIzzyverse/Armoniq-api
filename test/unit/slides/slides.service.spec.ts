import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { SlidesService } from '../../../src/services/slides.service';
import { SlideRepository } from '../../../src/repositories/slide.repository';
import { SlideModel } from '../../../src/models/slide.model';

describe('SlidesService', () => {
	let service: SlidesService;
	let mockSlideRepository: {
		create: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		findAll: ReturnType<typeof vi.fn>;
		findActive: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
	};

	const mockSlide: SlideModel = {
		id: 'slide-123',
		title: 'Nord Stage 4',
		description: 'The ultimate stage keyboard',
		image: 'https://slide.jpg',
		link: '/keyboards',
		ctaText: 'Explore Nord',
		ctaLink: '/keyboards/nord',
		order: 1,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockSlideRepository = {
			create: vi.fn().mockResolvedValue(mockSlide),
			findById: vi.fn(),
			findAll: vi.fn(),
			findActive: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
		};

		service = new SlidesService(
			mockSlideRepository as unknown as SlideRepository,
		);
	});

	describe('createSlide', () => {
		it('should create and return slide response dto', async () => {
			const result = await service.createSlide({
				title: 'Nord Stage 4',
				image: 'https://slide.jpg',
				order: 1,
			});

			expect(mockSlideRepository.create).toHaveBeenCalled();
			expect(result.id).toBe('slide-123');
			expect(result.title).toBe('Nord Stage 4');
		});
	});

	describe('getSlides', () => {
		it('should return paginated slides response', async () => {
			mockSlideRepository.findAll.mockResolvedValue({
				items: [mockSlide],
				total: 1,
			});

			const result = await service.getSlides({ page: 1, limit: 10 });
			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
		});
	});

	describe('getActiveSlides', () => {
		it('should return active slides list', async () => {
			mockSlideRepository.findActive.mockResolvedValue([mockSlide]);

			const result = await service.getActiveSlides();
			expect(result).toHaveLength(1);
			expect(result[0].id).toBe('slide-123');
		});
	});

	describe('getSlideById', () => {
		it('should return slide if found', async () => {
			mockSlideRepository.findById.mockResolvedValue(mockSlide);

			const result = await service.getSlideById('slide-123');
			expect(result.id).toBe('slide-123');
		});

		it('should throw NotFoundException if slide not found', async () => {
			mockSlideRepository.findById.mockResolvedValue(null);

			await expect(service.getSlideById('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('updateSlide', () => {
		it('should update and return slide', async () => {
			mockSlideRepository.findById.mockResolvedValue(mockSlide);
			mockSlideRepository.update.mockResolvedValue({
				...mockSlide,
				title: 'Updated Title',
			});

			const result = await service.updateSlide('slide-123', {
				title: 'Updated Title',
			});

			expect(result.title).toBe('Updated Title');
		});

		it('should throw NotFoundException if slide to update does not exist', async () => {
			mockSlideRepository.findById.mockResolvedValue(null);

			await expect(
				service.updateSlide('bad-id', { title: 'Test' }),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('deleteSlide', () => {
		it('should delete slide if found', async () => {
			mockSlideRepository.findById.mockResolvedValue(mockSlide);
			mockSlideRepository.delete.mockResolvedValue(true);

			await expect(
				service.deleteSlide('slide-123'),
			).resolves.toBeUndefined();
			expect(mockSlideRepository.delete).toHaveBeenCalledWith(
				'slide-123',
			);
		});

		it('should throw NotFoundException if slide to delete not found', async () => {
			mockSlideRepository.findById.mockResolvedValue(null);

			await expect(service.deleteSlide('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});
});
