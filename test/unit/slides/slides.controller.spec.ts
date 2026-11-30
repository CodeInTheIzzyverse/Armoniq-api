import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SlidesController } from '../../../src/controllers/slides.controller';
import { SlidesService } from '../../../src/services/slides.service';
import { SlideResponseDto } from '../../../src/dto/slides';

describe('SlidesController', () => {
	let controller: SlidesController;
	let mockSlidesService: {
		createSlide: ReturnType<typeof vi.fn>;
		getSlides: ReturnType<typeof vi.fn>;
		getActiveSlides: ReturnType<typeof vi.fn>;
		getSlideById: ReturnType<typeof vi.fn>;
		updateSlide: ReturnType<typeof vi.fn>;
		deleteSlide: ReturnType<typeof vi.fn>;
	};

	const mockSlideResponse: SlideResponseDto = {
		id: 'slide-123',
		title: 'Nord Stage 4',
		image: 'https://slide.jpg',
		order: 1,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockSlidesService = {
			createSlide: vi.fn().mockResolvedValue(mockSlideResponse),
			getSlides: vi.fn().mockResolvedValue({
				data: [mockSlideResponse],
				meta: { total: 1, page: 1, limit: 10, pages: 1 },
			}),
			getActiveSlides: vi.fn().mockResolvedValue([mockSlideResponse]),
			getSlideById: vi.fn().mockResolvedValue(mockSlideResponse),
			updateSlide: vi.fn().mockResolvedValue(mockSlideResponse),
			deleteSlide: vi.fn().mockResolvedValue(undefined),
		};

		controller = new SlidesController(
			mockSlidesService as unknown as SlidesService,
		);
	});

	describe('getSlides', () => {
		it('should return paginated slides', async () => {
			const result = await controller.getSlides({ page: 1, limit: 10 });
			expect(result.data).toHaveLength(1);
			expect(mockSlidesService.getSlides).toHaveBeenCalledWith({
				page: 1,
				limit: 10,
			});
		});
	});

	describe('getActiveSlides', () => {
		it('should return active slides', async () => {
			const result = await controller.getActiveSlides();
			expect(result).toHaveLength(1);
			expect(mockSlidesService.getActiveSlides).toHaveBeenCalled();
		});
	});

	describe('getSlideById', () => {
		it('should return slide by ID', async () => {
			const result = await controller.getSlideById('slide-123');
			expect(result).toBe(mockSlideResponse);
			expect(mockSlidesService.getSlideById).toHaveBeenCalledWith(
				'slide-123',
			);
		});
	});

	describe('createSlide', () => {
		it('should create slide and return result', async () => {
			const dto = {
				title: 'Nord Stage 4',
				image: 'https://slide.jpg',
			};
			const result = await controller.createSlide(dto);
			expect(result).toBe(mockSlideResponse);
			expect(mockSlidesService.createSlide).toHaveBeenCalledWith(dto);
		});
	});

	describe('updateSlide', () => {
		it('should update slide and return result', async () => {
			const dto = { title: 'Updated' };
			const result = await controller.updateSlide('slide-123', dto);
			expect(result).toBe(mockSlideResponse);
			expect(mockSlidesService.updateSlide).toHaveBeenCalledWith(
				'slide-123',
				dto,
			);
		});
	});

	describe('deleteSlide', () => {
		it('should delete slide', async () => {
			await expect(
				controller.deleteSlide('slide-123'),
			).resolves.toBeUndefined();
			expect(mockSlidesService.deleteSlide).toHaveBeenCalledWith(
				'slide-123',
			);
		});
	});
});
