import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Slide, SlideDocument } from '../database/schemas/slide.schema';
import {
	CreateSlideModel,
	SlideModel,
	UpdateSlideModel,
} from '../models/slide.model';

@Injectable()
export class SlideRepository {
	constructor(
		@InjectModel(Slide.name)
		private readonly slideModel: Model<SlideDocument>,
	) {}

	async create(data: CreateSlideModel): Promise<SlideModel> {
		const created = new this.slideModel({
			title: data.title,
			description: data.description,
			image: data.image,
			link: data.link,
			ctaText: data.ctaText,
			ctaLink: data.ctaLink,
			order: data.order ?? 0,
			isActive: data.isActive ?? true,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<SlideModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.slideModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc) : null;
	}

	async findAll(
		filter: { isActive?: boolean } = {},
		page: number = 1,
		limit: number = 20,
	): Promise<{ items: SlideModel[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.isActive !== undefined) {
			query.isActive = filter.isActive;
		}

		const skip = (page - 1) * limit;

		const [docs, total] = await Promise.all([
			this.slideModel
				.find(query)
				.sort({ order: 1, createdAt: -1 })
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.slideModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async findActive(): Promise<SlideModel[]> {
		const docs = await this.slideModel
			.find({ isActive: true })
			.sort({ order: 1, createdAt: -1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc));
	}

	async update(
		id: string,
		data: UpdateSlideModel,
	): Promise<SlideModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;

		const updated = await this.slideModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}

		const result = await this.slideModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		title: string;
		description?: string;
		image: string;
		link?: string;
		ctaText?: string;
		ctaLink?: string;
		order: number;
		isActive: boolean;
		createdAt?: Date;
		updatedAt?: Date;
	}): SlideModel {
		return {
			id: rawDoc._id.toString(),
			title: rawDoc.title,
			description: rawDoc.description,
			image: rawDoc.image,
			link: rawDoc.link,
			ctaText: rawDoc.ctaText,
			ctaLink: rawDoc.ctaLink,
			order: rawDoc.order,
			isActive: rawDoc.isActive,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
