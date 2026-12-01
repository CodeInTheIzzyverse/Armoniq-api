import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Review, ReviewDocument } from '../database/schemas/review.schema';
import {
	RatingDistributionModel,
	ReviewAuthorModel,
	ReviewModel,
	ReviewsFilterModel,
	ReviewSummaryModel,
} from '../models/review.model';

@Injectable()
export class ReviewRepository {
	constructor(
		@InjectModel(Review.name)
		private readonly reviewModel: Model<ReviewDocument>,
	) {}

	async create(data: {
		userId: string;
		productId: string;
		rating: number;
		title: string;
		comment?: string;
		isApproved?: boolean;
	}): Promise<ReviewModel> {
		const created = new this.reviewModel({
			userId: new Types.ObjectId(data.userId),
			productId: new Types.ObjectId(data.productId),
			rating: data.rating,
			title: data.title,
			comment: data.comment,
			isApproved: data.isApproved ?? true,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<ReviewModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.reviewModel
			.findById(id)
			.populate('userId', 'firstName lastName email avatar')
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findByUserIdAndProductId(
		userId: string,
		productId: string,
	): Promise<ReviewModel | null> {
		if (
			!Types.ObjectId.isValid(userId) ||
			!Types.ObjectId.isValid(productId)
		) {
			return null;
		}

		const doc = await this.reviewModel
			.findOne({
				userId: new Types.ObjectId(userId),
				productId: new Types.ObjectId(productId),
			})
			.populate('userId', 'firstName lastName email avatar')
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findAll(
		filter: ReviewsFilterModel = {},
		page: number = 1,
		limit: number = 10,
		sortBy: 'createdAt' | 'rating' = 'createdAt',
		sortOrder: 'asc' | 'desc' = 'desc',
	): Promise<{ items: ReviewModel[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.productId && Types.ObjectId.isValid(filter.productId)) {
			query.productId = new Types.ObjectId(filter.productId);
		}
		if (filter.userId && Types.ObjectId.isValid(filter.userId)) {
			query.userId = new Types.ObjectId(filter.userId);
		}
		if (filter.rating !== undefined) {
			query.rating = filter.rating;
		}
		if (filter.isApproved !== undefined) {
			query.isApproved = filter.isApproved;
		}

		const skip = (page - 1) * limit;
		const sortOption: Record<string, 1 | -1> = {
			[sortBy]: sortOrder === 'asc' ? 1 : -1,
		};

		const [docs, total] = await Promise.all([
			this.reviewModel
				.find(query)
				.populate('userId', 'firstName lastName email avatar')
				.sort(sortOption)
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.reviewModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async update(
		id: string,
		data: Partial<{
			rating: number;
			title: string;
			comment?: string;
			isApproved: boolean;
		}>,
	): Promise<ReviewModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updated = await this.reviewModel
			.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after' })
			.populate('userId', 'firstName lastName email avatar')
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}

		const result = await this.reviewModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	async getProductReviewSummary(
		productId: string,
	): Promise<ReviewSummaryModel> {
		const defaultDistribution: RatingDistributionModel = {
			1: 0,
			2: 0,
			3: 0,
			4: 0,
			5: 0,
		};

		if (!Types.ObjectId.isValid(productId)) {
			return {
				averageRating: 0,
				totalReviews: 0,
				distribution: defaultDistribution,
			};
		}

		interface AggregationResult {
			stats: Array<{ totalReviews: number; averageRating: number }>;
			distribution: Array<{ _id: number; count: number }>;
		}

		const [result] = (await this.reviewModel
			.aggregate([
				{
					$match: {
						productId: new Types.ObjectId(productId),
						isApproved: true,
					},
				},
				{
					$facet: {
						stats: [
							{
								$group: {
									_id: null,
									totalReviews: { $sum: 1 },
									averageRating: { $avg: '$rating' },
								},
							},
						],
						distribution: [
							{
								$group: {
									_id: '$rating',
									count: { $sum: 1 },
								},
							},
						],
					},
				},
			])
			.exec()) as [AggregationResult];

		if (!result || !result.stats || result.stats.length === 0) {
			return {
				averageRating: 0,
				totalReviews: 0,
				distribution: defaultDistribution,
			};
		}

		const { totalReviews, averageRating } = result.stats[0];
		const distribution: RatingDistributionModel = {
			...defaultDistribution,
		};

		for (const item of result.distribution ?? []) {
			const ratingKey = item._id as 1 | 2 | 3 | 4 | 5;
			if (ratingKey >= 1 && ratingKey <= 5) {
				distribution[ratingKey] = item.count;
			}
		}

		return {
			averageRating: Math.round(averageRating * 10) / 10,
			totalReviews,
			distribution,
		};
	}

	async countByProductId(
		productId: string,
		isApprovedOnly: boolean = true,
	): Promise<number> {
		if (!Types.ObjectId.isValid(productId)) {
			return 0;
		}

		const query: Record<string, unknown> = {
			productId: new Types.ObjectId(productId),
		};

		if (isApprovedOnly) {
			query.isApproved = true;
		}

		return this.reviewModel.countDocuments(query).exec();
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		userId:
			| Types.ObjectId
			| string
			| {
					_id: Types.ObjectId | string;
					firstName: string;
					lastName: string;
					email?: string;
					avatar?: string;
			  };
		productId: Types.ObjectId | string;
		rating: number;
		title: string;
		comment?: string;
		isApproved: boolean;
		createdAt?: Date;
		updatedAt?: Date;
	}): ReviewModel {
		let userIdStr = '';
		let author: ReviewAuthorModel | undefined;

		if (
			typeof rawDoc.userId === 'object' &&
			rawDoc.userId !== null &&
			'firstName' in rawDoc.userId
		) {
			userIdStr = rawDoc.userId._id.toString();
			author = {
				id: userIdStr,
				firstName: rawDoc.userId.firstName,
				lastName: rawDoc.userId.lastName,
				email: rawDoc.userId.email,
				avatar: rawDoc.userId.avatar,
			};
		} else if (rawDoc.userId) {
			userIdStr = rawDoc.userId.toString();
		}

		return {
			id: rawDoc._id.toString(),
			userId: userIdStr,
			productId: rawDoc.productId.toString(),
			rating: rawDoc.rating,
			title: rawDoc.title,
			comment: rawDoc.comment,
			isApproved: rawDoc.isApproved,
			author,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
