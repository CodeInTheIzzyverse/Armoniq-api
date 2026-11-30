import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BlogPostsController } from '../../../src/controllers/blog-posts.controller';
import { BlogPostsService } from '../../../src/services/blog-posts.service';
import { BlogPostResponseDto } from '../../../src/dto/blog';
import { BlogPostStatus } from '../../../src/enums';

describe('BlogPostsController', () => {
	let controller: BlogPostsController;
	let mockBlogPostsService: {
		createPost: ReturnType<typeof vi.fn>;
		getPublishedPosts: ReturnType<typeof vi.fn>;
		getAdminPosts: ReturnType<typeof vi.fn>;
		getPostBySlug: ReturnType<typeof vi.fn>;
		updatePost: ReturnType<typeof vi.fn>;
		deletePost: ReturnType<typeof vi.fn>;
	};

	const mockPostResponse: BlogPostResponseDto = {
		id: 'post-123',
		authorId: 'user-123',
		title: 'Guitar Masterclass',
		slug: 'guitar-masterclass',
		content: 'Content',
		status: BlogPostStatus.PUBLISHED,
		tags: ['Guitar'],
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockBlogPostsService = {
			createPost: vi.fn().mockResolvedValue(mockPostResponse),
			getPublishedPosts: vi.fn().mockResolvedValue({
				data: [mockPostResponse],
				meta: { total: 1, page: 1, limit: 10, pages: 1 },
			}),
			getAdminPosts: vi.fn().mockResolvedValue({
				data: [mockPostResponse],
				meta: { total: 1, page: 1, limit: 10, pages: 1 },
			}),
			getPostBySlug: vi.fn().mockResolvedValue(mockPostResponse),
			updatePost: vi.fn().mockResolvedValue(mockPostResponse),
			deletePost: vi.fn().mockResolvedValue(undefined),
		};

		controller = new BlogPostsController(
			mockBlogPostsService as unknown as BlogPostsService,
		);
	});

	describe('getPublishedPosts', () => {
		it('should return published posts', async () => {
			const result = await controller.getPublishedPosts({
				page: 1,
				limit: 10,
			});
			expect(result.data).toHaveLength(1);
			expect(mockBlogPostsService.getPublishedPosts).toHaveBeenCalled();
		});
	});

	describe('getAdminPosts', () => {
		it('should return admin posts', async () => {
			const result = await controller.getAdminPosts({
				status: BlogPostStatus.DRAFT,
			});
			expect(result.data).toHaveLength(1);
			expect(mockBlogPostsService.getAdminPosts).toHaveBeenCalled();
		});
	});

	describe('getPostBySlug', () => {
		it('should return post by slug', async () => {
			const result = await controller.getPostBySlug('guitar-masterclass');
			expect(result).toBe(mockPostResponse);
			expect(mockBlogPostsService.getPostBySlug).toHaveBeenCalledWith(
				'guitar-masterclass',
			);
		});
	});

	describe('createPost', () => {
		it('should create post and return result', async () => {
			const dto = {
				title: 'Guitar Masterclass',
				content: 'Content',
			};

			const result = await controller.createPost('user-123', dto);
			expect(result).toBe(mockPostResponse);
			expect(mockBlogPostsService.createPost).toHaveBeenCalledWith(
				'user-123',
				dto,
			);
		});
	});

	describe('updatePost', () => {
		it('should update post and return result', async () => {
			const dto = { title: 'Updated' };
			const result = await controller.updatePost('post-123', dto);
			expect(result).toBe(mockPostResponse);
			expect(mockBlogPostsService.updatePost).toHaveBeenCalledWith(
				'post-123',
				dto,
			);
		});
	});

	describe('deletePost', () => {
		it('should delete post', async () => {
			await expect(
				controller.deletePost('post-123'),
			).resolves.toBeUndefined();
			expect(mockBlogPostsService.deletePost).toHaveBeenCalledWith(
				'post-123',
			);
		});
	});
});
