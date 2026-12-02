import {
	ConflictException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { BlogPostStatus } from '../enums';
import {
	BlogPostResponseDto,
	BlogPostsQueryDto,
	CreateBlogPostDto,
	UpdateBlogPostDto,
} from '../dto/blog';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { BlogPostModel } from '../models/blog-post.model';
import { BlogPostRepository } from '../repositories/blog-post.repository';
import { slugify } from '../utils/slug';

@Injectable()
export class BlogPostsService {
	constructor(private readonly blogPostRepository: BlogPostRepository) {}

	async createPost(
		authorId: string,
		dto: CreateBlogPostDto,
	): Promise<BlogPostResponseDto> {
		const rawSlug = dto.slug?.trim() || dto.title;
		let finalSlug = slugify(rawSlug);

		const existing = await this.blogPostRepository.findBySlug(finalSlug);
		if (existing) {
			if (dto.slug?.trim()) {
				throw new ConflictException(
					`A blog post with slug "${dto.slug}" already exists`,
				);
			}
			finalSlug = `${finalSlug}-${Date.now().toString(36)}`;
		}

		const status = dto.status ?? BlogPostStatus.DRAFT;
		const publishedAt =
			status === BlogPostStatus.PUBLISHED ? new Date() : undefined;

		const post = await this.blogPostRepository.create({
			authorId,
			title: dto.title,
			slug: finalSlug,
			excerpt: dto.excerpt,
			content: dto.content,
			coverImage: dto.coverImage,
			status,
			tags: dto.tags ?? [],
			metaTitle: dto.metaTitle,
			metaDescription: dto.metaDescription,
			publishedAt,
		});

		const populated = await this.blogPostRepository.findById(post.id);
		return this.mapToResponseDto(populated ?? post);
	}

	async getPublishedPosts(
		query: BlogPostsQueryDto,
	): Promise<PaginatedResponseDto<BlogPostResponseDto>> {
		const {
			page = 1,
			limit = 10,
			search,
			tag,
			sortBy = 'publishedAt',
			sortOrder = 'desc',
		} = query;

		const { items, total } = await this.blogPostRepository.findAll(
			{
				status: BlogPostStatus.PUBLISHED,
				search,
				tag,
			},
			page,
			limit,
			sortBy,
			sortOrder,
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

	async getAdminPosts(
		query: BlogPostsQueryDto,
	): Promise<PaginatedResponseDto<BlogPostResponseDto>> {
		const {
			page = 1,
			limit = 10,
			status,
			authorId,
			tag,
			search,
			sortBy = 'createdAt',
			sortOrder = 'desc',
		} = query;

		const { items, total } = await this.blogPostRepository.findAll(
			{
				status,
				authorId,
				tag,
				search,
			},
			page,
			limit,
			sortBy,
			sortOrder,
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

	async getPostBySlug(slugOrId: string): Promise<BlogPostResponseDto> {
		let post = await this.blogPostRepository.findBySlug(slugOrId);
		if (!post) {
			post = await this.blogPostRepository.findById(slugOrId);
		}
		if (!post) {
			throw new NotFoundException(
				`Blog post with slug or ID "${slugOrId}" not found`,
			);
		}

		return this.mapToResponseDto(post);
	}

	async getPostById(id: string): Promise<BlogPostResponseDto> {
		const post = await this.blogPostRepository.findById(id);
		if (!post) {
			throw new NotFoundException(`Blog post with ID "${id}" not found`);
		}

		return this.mapToResponseDto(post);
	}

	async updatePost(
		id: string,
		dto: UpdateBlogPostDto,
	): Promise<BlogPostResponseDto> {
		const existing = await this.blogPostRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Blog post with ID "${id}" not found`);
		}

		let finalSlug = existing.slug;
		if (dto.slug && dto.slug.trim() !== existing.slug) {
			const candidateSlug = slugify(dto.slug);
			const conflict =
				await this.blogPostRepository.findBySlug(candidateSlug);
			if (conflict && conflict.id !== id) {
				throw new ConflictException(
					`A blog post with slug "${dto.slug}" already exists`,
				);
			}
			finalSlug = candidateSlug;
		}

		let publishedAt = existing.publishedAt;
		if (
			dto.status === BlogPostStatus.PUBLISHED &&
			existing.status !== BlogPostStatus.PUBLISHED &&
			!publishedAt
		) {
			publishedAt = new Date();
		}

		const updated = await this.blogPostRepository.update(id, {
			title: dto.title,
			slug: finalSlug,
			excerpt: dto.excerpt,
			content: dto.content,
			coverImage: dto.coverImage,
			status: dto.status,
			tags: dto.tags,
			metaTitle: dto.metaTitle,
			metaDescription: dto.metaDescription,
			publishedAt,
		});

		return this.mapToResponseDto(updated ?? existing);
	}

	async deletePost(id: string): Promise<void> {
		const existing = await this.blogPostRepository.findById(id);
		if (!existing) {
			throw new NotFoundException(`Blog post with ID "${id}" not found`);
		}

		await this.blogPostRepository.delete(id);
	}

	private mapToResponseDto(post: BlogPostModel): BlogPostResponseDto {
		return {
			id: post.id,
			authorId: post.authorId,
			author: post.author
				? {
						id: post.author.id,
						firstName: post.author.firstName,
						lastName: post.author.lastName,
						email: post.author.email,
					}
				: undefined,
			title: post.title,
			slug: post.slug,
			excerpt: post.excerpt,
			content: post.content,
			coverImage: post.coverImage,
			status: post.status,
			tags: post.tags,
			metaTitle: post.metaTitle,
			metaDescription: post.metaDescription,
			publishedAt: post.publishedAt,
			createdAt: post.createdAt,
			updatedAt: post.updatedAt,
		};
	}
}
