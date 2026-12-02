import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { BlogPostsService } from '../../../src/services/blog-posts.service';
import { BlogPostRepository } from '../../../src/repositories/blog-post.repository';
import { BlogPostStatus } from '../../../src/enums';
import { BlogPostModel } from '../../../src/models/blog-post.model';

describe('BlogPostsService', () => {
	let service: BlogPostsService;
	let mockBlogPostRepository: {
		create: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		findBySlug: ReturnType<typeof vi.fn>;
		findAll: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
	};

	const mockAuthorId = 'user-123';
	const mockPostId = 'post-123';

	const mockPost: BlogPostModel = {
		id: mockPostId,
		authorId: mockAuthorId,
		author: {
			id: mockAuthorId,
			firstName: 'Carlos',
			lastName: 'Santana',
			email: 'carlos@santana.com',
		},
		title: 'Guitar Masterclass',
		slug: 'guitar-masterclass',
		excerpt: 'Scale secrets',
		content: '# Content\n\nScale breakdown...',
		coverImage: 'https://cover.jpg',
		status: BlogPostStatus.PUBLISHED,
		tags: ['Guitar'],
		metaTitle: 'Masterclass',
		metaDescription: 'Scale secrets',
		publishedAt: new Date(),
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockBlogPostRepository = {
			create: vi.fn().mockResolvedValue(mockPost),
			findById: vi.fn(),
			findBySlug: vi.fn(),
			findAll: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
		};

		service = new BlogPostsService(
			mockBlogPostRepository as unknown as BlogPostRepository,
		);
	});

	describe('createPost', () => {
		it('should create post and auto-generate slug', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(null);
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);

			const result = await service.createPost(mockAuthorId, {
				title: 'Guitar Masterclass',
				content: '# Content',
				status: BlogPostStatus.PUBLISHED,
			});

			expect(mockBlogPostRepository.create).toHaveBeenCalled();
			expect(result.id).toBe(mockPostId);
			expect(result.slug).toBe('guitar-masterclass');
		});

		it('should throw ConflictException if custom slug is already taken', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(mockPost);

			await expect(
				service.createPost(mockAuthorId, {
					title: 'New Post',
					slug: 'guitar-masterclass',
					content: 'Content',
				}),
			).rejects.toThrow(ConflictException);
		});

		it('should append random suffix if auto-generated slug conflicts', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(mockPost);
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);

			await service.createPost(mockAuthorId, {
				title: 'Guitar Masterclass',
				content: 'Content',
			});

			const createCall = mockBlogPostRepository.create.mock.calls[0] as [
				{ slug: string },
			];
			expect(createCall[0].slug).toMatch(
				/^guitar-masterclass-[a-z0-9]+$/,
			);
		});
	});

	describe('getPublishedPosts', () => {
		it('should return published posts', async () => {
			mockBlogPostRepository.findAll.mockResolvedValue({
				items: [mockPost],
				total: 1,
			});

			const result = await service.getPublishedPosts({
				page: 1,
				limit: 10,
			});
			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
		});
	});

	describe('getAdminPosts', () => {
		it('should return all posts with admin filters', async () => {
			mockBlogPostRepository.findAll.mockResolvedValue({
				items: [mockPost],
				total: 1,
			});

			const result = await service.getAdminPosts({
				status: BlogPostStatus.DRAFT,
			});
			expect(result.data).toHaveLength(1);
			expect(mockBlogPostRepository.findAll).toHaveBeenCalled();
		});
	});

	describe('getPostBySlug', () => {
		it('should return post if slug found', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(mockPost);

			const result = await service.getPostBySlug('guitar-masterclass');
			expect(result.id).toBe(mockPostId);
		});

		it('should fall back to finding by ID when slug lookup returns null', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(null);
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);

			const result = await service.getPostBySlug(mockPostId);
			expect(mockBlogPostRepository.findById).toHaveBeenCalledWith(
				mockPostId,
			);
			expect(result.id).toBe(mockPostId);
		});

		it('should throw NotFoundException if neither slug nor ID is found', async () => {
			mockBlogPostRepository.findBySlug.mockResolvedValue(null);
			mockBlogPostRepository.findById.mockResolvedValue(null);

			await expect(service.getPostBySlug('unknown')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('getPostById', () => {
		it('should return post if found', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);

			const result = await service.getPostById(mockPostId);
			expect(result.id).toBe(mockPostId);
		});

		it('should throw NotFoundException if ID not found', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(null);

			await expect(service.getPostById('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('updatePost', () => {
		it('should update post and return updated model', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);
			mockBlogPostRepository.update.mockResolvedValue({
				...mockPost,
				title: 'Updated Title',
			});

			const result = await service.updatePost(mockPostId, {
				title: 'Updated Title',
			});
			expect(result.title).toBe('Updated Title');
		});

		it('should throw NotFoundException if post to update does not exist', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(null);

			await expect(
				service.updatePost('bad-id', { title: 'Test' }),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ConflictException if updated slug conflicts with another post', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);
			mockBlogPostRepository.findBySlug.mockResolvedValue({
				...mockPost,
				id: 'other-post',
				slug: 'conflict-slug',
			});

			await expect(
				service.updatePost(mockPostId, {
					slug: 'conflict-slug',
				}),
			).rejects.toThrow(ConflictException);
		});
	});

	describe('deletePost', () => {
		it('should delete post if found', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(mockPost);
			mockBlogPostRepository.delete.mockResolvedValue(true);

			await expect(
				service.deletePost(mockPostId),
			).resolves.toBeUndefined();
			expect(mockBlogPostRepository.delete).toHaveBeenCalledWith(
				mockPostId,
			);
		});

		it('should throw NotFoundException if post not found', async () => {
			mockBlogPostRepository.findById.mockResolvedValue(null);

			await expect(service.deletePost('bad-id')).rejects.toThrow(
				NotFoundException,
			);
		});
	});
});
