import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	BlogPost,
	BlogPostDocument,
} from '../database/schemas/blog-post.schema';
import {
	BlogPostAuthorModel,
	BlogPostModel,
	BlogPostsFilterModel,
	CreateBlogPostModel,
	UpdateBlogPostModel,
} from '../models/blog-post.model';

@Injectable()
export class BlogPostRepository {
	constructor(
		@InjectModel(BlogPost.name)
		private readonly blogPostModel: Model<BlogPostDocument>,
	) {}

	async create(data: CreateBlogPostModel): Promise<BlogPostModel> {
		const created = new this.blogPostModel({
			authorId: new Types.ObjectId(data.authorId),
			title: data.title,
			slug: data.slug,
			excerpt: data.excerpt,
			content: data.content,
			coverImage: data.coverImage,
			status: data.status,
			tags: data.tags ?? [],
			metaTitle: data.metaTitle,
			metaDescription: data.metaDescription,
			publishedAt: data.publishedAt,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<BlogPostModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.blogPostModel
			.findById(id)
			.populate('authorId', 'firstName lastName email')
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findBySlug(slug: string): Promise<BlogPostModel | null> {
		const doc = await this.blogPostModel
			.findOne({ slug: slug.toLowerCase() })
			.populate('authorId', 'firstName lastName email')
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findAll(
		filter: BlogPostsFilterModel = {},
		page: number = 1,
		limit: number = 10,
		sortBy: 'publishedAt' | 'createdAt' | 'title' = 'publishedAt',
		sortOrder: 'asc' | 'desc' = 'desc',
	): Promise<{ items: BlogPostModel[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.status) {
			query.status = filter.status;
		}
		if (filter.authorId && Types.ObjectId.isValid(filter.authorId)) {
			query.authorId = new Types.ObjectId(filter.authorId);
		}
		if (filter.tag) {
			query.tags = filter.tag;
		}
		if (filter.search) {
			const searchRegex = new RegExp(filter.search.trim(), 'i');
			query.$or = [
				{ title: searchRegex },
				{ excerpt: searchRegex },
				{ content: searchRegex },
			];
		}

		const skip = (page - 1) * limit;
		const sortOption: Record<string, 1 | -1> = {
			[sortBy]: sortOrder === 'asc' ? 1 : -1,
		};

		const [docs, total] = await Promise.all([
			this.blogPostModel
				.find(query)
				.populate('authorId', 'firstName lastName email')
				.sort(sortOption)
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.blogPostModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async update(
		id: string,
		data: UpdateBlogPostModel,
	): Promise<BlogPostModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;
		delete updateData.authorId;

		const updated = await this.blogPostModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.populate('authorId', 'firstName lastName email')
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}

		const result = await this.blogPostModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		authorId:
			| Types.ObjectId
			| string
			| {
					_id: Types.ObjectId | string;
					firstName: string;
					lastName: string;
					email: string;
			  };
		title: string;
		slug: string;
		excerpt?: string;
		content: string;
		coverImage?: string;
		status: BlogPost['status'];
		tags?: string[];
		metaTitle?: string;
		metaDescription?: string;
		publishedAt?: Date;
		createdAt?: Date;
		updatedAt?: Date;
	}): BlogPostModel {
		let authorIdStr = '';
		let author: BlogPostAuthorModel | undefined;

		if (
			typeof rawDoc.authorId === 'object' &&
			rawDoc.authorId !== null &&
			'firstName' in rawDoc.authorId
		) {
			authorIdStr = rawDoc.authorId._id.toString();
			author = {
				id: authorIdStr,
				firstName: rawDoc.authorId.firstName,
				lastName: rawDoc.authorId.lastName,
				email: rawDoc.authorId.email,
			};
		} else if (rawDoc.authorId) {
			authorIdStr = rawDoc.authorId.toString();
		}

		return {
			id: rawDoc._id.toString(),
			authorId: authorIdStr,
			author,
			title: rawDoc.title,
			slug: rawDoc.slug,
			excerpt: rawDoc.excerpt,
			content: rawDoc.content,
			coverImage: rawDoc.coverImage,
			status: rawDoc.status,
			tags: rawDoc.tags ?? [],
			metaTitle: rawDoc.metaTitle,
			metaDescription: rawDoc.metaDescription,
			publishedAt: rawDoc.publishedAt,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
