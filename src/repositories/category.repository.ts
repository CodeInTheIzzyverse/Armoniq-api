import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	Category,
	CategoryDocument,
} from '../database/schemas/category.schema';
import {
	CategoryModel,
	CreateCategoryModel,
	UpdateCategoryModel,
} from '../models/category.model';

@Injectable()
export class CategoryRepository {
	constructor(
		@InjectModel(Category.name)
		private readonly categoryModel: Model<CategoryDocument>,
	) {}

	async create(data: CreateCategoryModel): Promise<CategoryModel> {
		const created = new this.categoryModel(data);
		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findAll(activeOnly: boolean = false): Promise<CategoryModel[]> {
		const filter: Record<string, unknown> = {};
		if (activeOnly) {
			filter.isActive = true;
		}

		const docs = await this.categoryModel
			.find(filter)
			.sort({ name: 1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc as CategoryDocument));
	}

	async findById(id: string): Promise<CategoryModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const doc = await this.categoryModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc as CategoryDocument) : null;
	}

	async findBySlug(slug: string): Promise<CategoryModel | null> {
		const doc = await this.categoryModel
			.findOne({ slug: slug.toLowerCase() })
			.lean()
			.exec();
		return doc ? this.mapToModel(doc as CategoryDocument) : null;
	}

	async update(
		id: string,
		data: UpdateCategoryModel,
	): Promise<CategoryModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const updated = await this.categoryModel
			.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after' })
			.lean()
			.exec();

		return updated ? this.mapToModel(updated as CategoryDocument) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const result = await this.categoryModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	async existsBySlug(slug: string, excludeId?: string): Promise<boolean> {
		const filter: Record<string, unknown> = { slug: slug.toLowerCase() };
		if (excludeId && Types.ObjectId.isValid(excludeId)) {
			filter._id = { $ne: new Types.ObjectId(excludeId) };
		}
		const count = await this.categoryModel.countDocuments(filter).exec();
		return count > 0;
	}

	async existsById(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const count = await this.categoryModel
			.countDocuments({ _id: new Types.ObjectId(id) })
			.exec();
		return count > 0;
	}

	private mapToModel(doc: CategoryDocument): CategoryModel {
		return {
			id: doc._id.toString(),
			name: doc.name,
			slug: doc.slug,
			description: doc.description,
			image: doc.image,
			isActive: doc.isActive,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
		};
	}
}
