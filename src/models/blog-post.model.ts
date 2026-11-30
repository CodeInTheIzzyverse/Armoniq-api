import { BlogPostStatus } from '../enums';

export interface BlogPostAuthorModel {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
}

export interface BlogPostModel {
	id: string;
	authorId: string;
	author?: BlogPostAuthorModel;
	title: string;
	slug: string;
	excerpt?: string;
	content: string;
	coverImage?: string;
	status: BlogPostStatus;
	tags: string[];
	metaTitle?: string;
	metaDescription?: string;
	publishedAt?: Date;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateBlogPostModel {
	authorId: string;
	title: string;
	slug?: string;
	excerpt?: string;
	content: string;
	coverImage?: string;
	status?: BlogPostStatus;
	tags?: string[];
	metaTitle?: string;
	metaDescription?: string;
	publishedAt?: Date;
}

export interface UpdateBlogPostModel {
	title?: string;
	slug?: string;
	excerpt?: string;
	content?: string;
	coverImage?: string;
	status?: BlogPostStatus;
	tags?: string[];
	metaTitle?: string;
	metaDescription?: string;
	publishedAt?: Date;
}

export interface BlogPostsFilterModel {
	status?: BlogPostStatus;
	authorId?: string;
	tag?: string;
	search?: string;
}
