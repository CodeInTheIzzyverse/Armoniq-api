import { Injectable, NotFoundException } from '@nestjs/common';
import {
	BannerResponseDto,
	BannersQueryDto,
	CreateBannerDto,
	UpdateBannerDto,
} from '../dto/banners';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { BannerModel } from '../models/banner.model';
import { BannerRepository } from '../repositories/banner.repository';

@Injectable()
export class BannersService {
	constructor(private readonly bannerRepository: BannerRepository) {}

	async createBanner(dto: CreateBannerDto): Promise<BannerResponseDto> {
		const banner = await this.bannerRepository.create({
			title: dto.title,
			description: dto.description,
			image: dto.image,
			link: dto.link,
			position: dto.position,
			isActive: dto.isActive,
			startAt: dto.startAt ? new Date(dto.startAt) : undefined,
			endAt: dto.endAt ? new Date(dto.endAt) : undefined,
		});

		return this.mapToResponseDto(banner);
	}

	async getBanners(
		query: BannersQueryDto,
	): Promise<PaginatedResponseDto<BannerResponseDto>> {
		const { page = 1, limit = 20, isActive } = query;

		const { items, total } = await this.bannerRepository.findAll(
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

	async getActiveBanners(): Promise<BannerResponseDto[]> {
		const banners = await this.bannerRepository.findActive();
		return banners.map((banner) => this.mapToResponseDto(banner));
	}

	async getBannerById(id: string): Promise<BannerResponseDto> {
		const banner = await this.bannerRepository.findById(id);
		if (!banner) {
			throw new NotFoundException(`Banner with ID "${id}" not found`);
		}

		return this.mapToResponseDto(banner);
	}

	async updateBanner(
		id: string,
		dto: UpdateBannerDto,
	): Promise<BannerResponseDto> {
		const existing = await this.bannerRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Banner with ID "${id}" not found`);
		}

		const updated = await this.bannerRepository.update(id, {
			title: dto.title,
			description: dto.description,
			image: dto.image,
			link: dto.link,
			position: dto.position,
			isActive: dto.isActive,
			startAt: dto.startAt ? new Date(dto.startAt) : undefined,
			endAt: dto.endAt ? new Date(dto.endAt) : undefined,
		});

		return this.mapToResponseDto(updated ?? existing);
	}

	async deleteBanner(id: string): Promise<void> {
		const existing = await this.bannerRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Banner with ID "${id}" not found`);
		}

		await this.bannerRepository.delete(id);
	}

	private mapToResponseDto(banner: BannerModel): BannerResponseDto {
		return {
			id: banner.id,
			title: banner.title,
			description: banner.description,
			image: banner.image,
			link: banner.link,
			position: banner.position,
			isActive: banner.isActive,
			startAt: banner.startAt,
			endAt: banner.endAt,
			createdAt: banner.createdAt,
			updatedAt: banner.updatedAt,
		};
	}
}
