import { Injectable } from '@nestjs/common';
import {
	StoreSettingsResponseDto,
	UpdateStoreSettingsDto,
} from '../dto/store-settings';
import { StoreSettingsModel } from '../models/store-settings.model';
import { StoreSettingsRepository } from '../repositories/store-settings.repository';

@Injectable()
export class StoreSettingsService {
	constructor(
		private readonly storeSettingsRepository: StoreSettingsRepository,
	) {}

	async getSettings(): Promise<StoreSettingsResponseDto> {
		const settings = await this.storeSettingsRepository.getSettings();
		return this.mapToResponseDto(settings);
	}

	async updateSettings(
		dto: UpdateStoreSettingsDto,
	): Promise<StoreSettingsResponseDto> {
		const updated = await this.storeSettingsRepository.updateSettings({
			storeName: dto.storeName,
			slogan: dto.slogan,
			description: dto.description,
			favicon: dto.favicon,
			headerLogo: dto.headerLogo,
			footerLogo: dto.footerLogo,
			isotipo: dto.isotipo,
			contact: dto.contact,
			socialLinks: dto.socialLinks,
			currency: dto.currency,
		});

		return this.mapToResponseDto(updated);
	}

	private mapToResponseDto(
		settings: StoreSettingsModel,
	): StoreSettingsResponseDto {
		return {
			id: settings.id,
			storeName: settings.storeName,
			slogan: settings.slogan,
			description: settings.description,
			favicon: settings.favicon,
			headerLogo: settings.headerLogo,
			footerLogo: settings.footerLogo,
			isotipo: settings.isotipo,
			contact: {
				email: settings.contact.email,
				phone: settings.contact.phone,
				address: settings.contact.address,
			},
			socialLinks: {
				facebook: settings.socialLinks.facebook,
				instagram: settings.socialLinks.instagram,
				twitter: settings.socialLinks.twitter,
				youtube: settings.socialLinks.youtube,
				tiktok: settings.socialLinks.tiktok,
			},
			currency: settings.currency,
			createdAt: settings.createdAt,
			updatedAt: settings.updatedAt,
		};
	}
}
