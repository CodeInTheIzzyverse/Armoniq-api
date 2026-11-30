import { Injectable, NotFoundException } from '@nestjs/common';
import {
	CreateSlideDto,
	SlideResponseDto,
	SlidesQueryDto,
	UpdateSlideDto,
} from '../dto/slides';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { SlideModel } from '../models/slide.model';
import { SlideRepository } from '../repositories/slide.repository';

@Injectable()
export class SlidesService {
	constructor(private readonly slideRepository: SlideRepository) {}

	async createSlide(dto: CreateSlideDto): Promise<SlideResponseDto> {
		const slide = await this.slideRepository.create({
			title: dto.title,
			description: dto.description,
			image: dto.image,
			link: dto.link,
			ctaText: dto.ctaText,
			ctaLink: dto.ctaLink,
			order: dto.order,
			isActive: dto.isActive,
		});

		return this.mapToResponseDto(slide);
	}

	async getSlides(
		query: SlidesQueryDto,
	): Promise<PaginatedResponseDto<SlideResponseDto>> {
		const { page = 1, limit = 20, isActive } = query;

		const { items, total } = await this.slideRepository.findAll(
			{ isActive },
			page,
			limit,
		);

		const pages = Math.ceil(total / limit) || 1;

		return {
			data: items.map((item) => this.mapToResponseDto(item)),
			meta: {
				total,
				page,
				limit,
				pages,
				hasNextPage: page < pages,
				hasPreviousPage: page > 1,
			},
		};
	}

	async getActiveSlides(): Promise<SlideResponseDto[]> {
		const slides = await this.slideRepository.findActive();
		return slides.map((slide) => this.mapToResponseDto(slide));
	}

	async getSlideById(id: string): Promise<SlideResponseDto> {
		const slide = await this.slideRepository.findById(id);
		if (!slide) {
			throw new NotFoundException(`Slide with ID "${id}" not found`);
		}

		return this.mapToResponseDto(slide);
	}

	async updateSlide(
		id: string,
		dto: UpdateSlideDto,
	): Promise<SlideResponseDto> {
		const existing = await this.slideRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Slide with ID "${id}" not found`);
		}

		const updated = await this.slideRepository.update(id, {
			title: dto.title,
			description: dto.description,
			image: dto.image,
			link: dto.link,
			ctaText: dto.ctaText,
			ctaLink: dto.ctaLink,
			order: dto.order,
			isActive: dto.isActive,
		});

		return this.mapToResponseDto(updated ?? existing);
	}

	async deleteSlide(id: string): Promise<void> {
		const existing = await this.slideRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Slide with ID "${id}" not found`);
		}

		await this.slideRepository.delete(id);
	}

	private mapToResponseDto(slide: SlideModel): SlideResponseDto {
		return {
			id: slide.id,
			title: slide.title,
			description: slide.description,
			image: slide.image,
			link: slide.link,
			ctaText: slide.ctaText,
			ctaLink: slide.ctaLink,
			order: slide.order,
			isActive: slide.isActive,
			createdAt: slide.createdAt,
			updatedAt: slide.updatedAt,
		};
	}
}
