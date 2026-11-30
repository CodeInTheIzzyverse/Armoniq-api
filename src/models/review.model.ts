export interface ReviewAuthorModel {
	id: string;
	firstName: string;
	lastName: string;
	email?: string;
	avatar?: string;
}

export interface ReviewModel {
	id: string;
	userId: string;
	productId: string;
	rating: number;
	title: string;
	comment?: string;
	isApproved: boolean;
	author?: ReviewAuthorModel;
	createdAt: Date;
	updatedAt: Date;
}

export interface RatingDistributionModel {
	1: number;
	2: number;
	3: number;
	4: number;
	5: number;
}

export interface ReviewSummaryModel {
	averageRating: number;
	totalReviews: number;
	distribution: RatingDistributionModel;
}

export interface ReviewsFilterModel {
	productId?: string;
	userId?: string;
	isApproved?: boolean;
	rating?: number;
}
