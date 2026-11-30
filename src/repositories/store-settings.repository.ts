import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	StoreSettings,
	StoreSettingsDocument,
} from '../database/schemas/store-settings.schema';
import {
	StoreSettingsModel,
	UpdateStoreSettingsModel,
} from '../models/store-settings.model';

@Injectable()
export class StoreSettingsRepository {
	constructor(
		@InjectModel(StoreSettings.name)
		private readonly storeSettingsModel: Model<StoreSettingsDocument>,
	) {}

	async getSettings(): Promise<StoreSettingsModel> {
		const doc = await this.storeSettingsModel.findOne().lean().exec();

		if (!doc) {
			const created = new this.storeSettingsModel({
				storeName: 'Armoniq',
				slogan: 'Premium Musical Instruments & Pro Audio',
				description:
					'Armoniq is the premier destination for instruments, studio gear, and audio accessories.',
				contact: {
					email: 'contact@armoniq.com',
					phone: '+57 300 123 4567',
					address: 'Bogotá, Colombia',
				},
				socialLinks: {
					facebook: 'https://facebook.com/armoniq',
					instagram: 'https://instagram.com/armoniq',
					youtube: 'https://youtube.com/@armoniq',
				},
				currency: 'COP',
			});
			const saved = await created.save();
			return this.mapToModel(saved);
		}

		return this.mapToModel(doc);
	}

	async updateSettings(
		data: UpdateStoreSettingsModel,
	): Promise<StoreSettingsModel> {
		let doc = await this.storeSettingsModel.findOne().exec();

		if (!doc) {
			doc = new this.storeSettingsModel({
				storeName: data.storeName ?? 'Armoniq',
				...data,
			});
			const saved = await doc.save();
			return this.mapToModel(saved);
		}

		if (data.storeName !== undefined) doc.storeName = data.storeName;
		if (data.slogan !== undefined) doc.slogan = data.slogan;
		if (data.description !== undefined) doc.description = data.description;
		if (data.favicon !== undefined) doc.favicon = data.favicon;
		if (data.headerLogo !== undefined) doc.headerLogo = data.headerLogo;
		if (data.footerLogo !== undefined) doc.footerLogo = data.footerLogo;
		if (data.isotipo !== undefined) doc.isotipo = data.isotipo;
		if (data.currency !== undefined) doc.currency = data.currency;

		if (data.contact) {
			doc.contact = {
				...doc.contact,
				...data.contact,
			};
		}

		if (data.socialLinks) {
			doc.socialLinks = {
				...doc.socialLinks,
				...data.socialLinks,
			};
		}

		const updated = await doc.save();
		return this.mapToModel(updated);
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		storeName: string;
		slogan?: string;
		description?: string;
		favicon?: string;
		headerLogo?: string;
		footerLogo?: string;
		isotipo?: string;
		contact?: {
			email?: string;
			phone?: string;
			address?: string;
		};
		socialLinks?: {
			facebook?: string;
			instagram?: string;
			twitter?: string;
			youtube?: string;
			tiktok?: string;
		};
		currency?: string;
		createdAt?: Date;
		updatedAt?: Date;
	}): StoreSettingsModel {
		return {
			id: rawDoc._id.toString(),
			storeName: rawDoc.storeName,
			slogan: rawDoc.slogan,
			description: rawDoc.description,
			favicon: rawDoc.favicon,
			headerLogo: rawDoc.headerLogo,
			footerLogo: rawDoc.footerLogo,
			isotipo: rawDoc.isotipo,
			contact: {
				email: rawDoc.contact?.email,
				phone: rawDoc.contact?.phone,
				address: rawDoc.contact?.address,
			},
			socialLinks: {
				facebook: rawDoc.socialLinks?.facebook,
				instagram: rawDoc.socialLinks?.instagram,
				twitter: rawDoc.socialLinks?.twitter,
				youtube: rawDoc.socialLinks?.youtube,
				tiktok: rawDoc.socialLinks?.tiktok,
			},
			currency: rawDoc.currency ?? 'COP',
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
