import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { BlogPostRepository } from '../../../src/repositories/blog-post.repository';
import { BlogPost } from '../../../src/database/schemas/blog-post.schema';
import { BlogPostStatus } from '../../../src/enums';

describe('BlogPostRepository', () => {
	let repository: BlogPostRepository;

	const mockPostId = new Types.ObjectId().toString();
	const mockAuthorId = new Types.ObjectId().toString();

	const mockBlogPostDoc = {
		_id: mockPostId,
		authorId: {
			_id: mockAuthorId,
			firstName: 'Carlos',
			lastName: 'Santana',
			email: 'carlos@santana.com',
		},
		title: 'Guitar Masterclass',
		slug: 'guitar-masterclass',
		excerpt: 'Learn blues scales',
		content: 'Full masterclass content',
		coverImage: 'https://cover.jpg',
		status: BlogPostStatus.PUBLISHED,
		tags: ['Guitar', 'Blues'],
		metaTitle: 'Masterclass',
		metaDescription: 'Scale tutorial',
		publishedAt: new Date('2026-11-01'),
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	let mockExec: ReturnType<typeof vi.fn>;
	let mockLean: ReturnType<typeof vi.fn>;
	let mockPopulate: ReturnType<typeof vi.fn>;
	let mockSkip: ReturnType<typeof vi.fn>;
	let mockLimit: ReturnType<typeof vi.fn>;
	let mockSort: ReturnType<typeof vi.fn>;

	class MockBlogPostModel {
		static find = vi.fn();
		static findById = vi.fn();
		static findOne = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockBlogPostDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		mockExec = vi.fn();
		mockLean = vi.fn().mockReturnValue({ exec: mockExec });
		mockLimit = vi.fn().mockReturnValue({ lean: mockLean });
		mockSkip = vi.fn().mockReturnValue({ limit: mockLimit });
		mockSort = vi.fn().mockReturnValue({ skip: mockSkip });
		mockPopulate = vi.fn().mockReturnValue({
			sort: mockSort,
			lean: mockLean,
		});

		MockBlogPostModel.find.mockReturnValue({ populate: mockPopulate });
		MockBlogPostModel.findById.mockReturnValue({ populate: mockPopulate });
		MockBlogPostModel.findOne.mockReturnValue({ populate: mockPopulate });
		MockBlogPostModel.findByIdAndUpdate.mockReturnValue({
			populate: mockPopulate,
		});
		MockBlogPostModel.findByIdAndDelete.mockReturnValue({
			exec: mockExec,
		});
		MockBlogPostModel.countDocuments.mockReturnValue({ exec: mockExec });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				BlogPostRepository,
				{
					provide: getModelToken(BlogPost.name),
					useValue: MockBlogPostModel,
				},
			],
		}).compile();

		repository = module.get<BlogPostRepository>(BlogPostRepository);
	});

	describe('create', () => {
		it('should create and return a blog post', async () => {
			const result = await repository.create({
				authorId: mockAuthorId,
				title: 'Guitar Masterclass',
				slug: 'guitar-masterclass',
				content: 'Full content',
				status: BlogPostStatus.PUBLISHED,
			});

			expect(result.id).toBe(mockPostId);
			expect(result.title).toBe('Guitar Masterclass');
			expect(result.authorId).toBe(mockAuthorId);
		});
	});

	describe('findById', () => {
		it('should return null if ID is invalid', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return post if found', async () => {
			mockExec.mockResolvedValue(mockBlogPostDoc);
			const result = await repository.findById(mockPostId);
			expect(result?.title).toBe('Guitar Masterclass');
		});

		it('should return null if not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findById(mockPostId);
			expect(result).toBeNull();
		});
	});

	describe('findBySlug', () => {
		it('should find post by slug', async () => {
			mockExec.mockResolvedValue(mockBlogPostDoc);
			const result = await repository.findBySlug('guitar-masterclass');
			expect(result?.slug).toBe('guitar-masterclass');
		});

		it('should return null if slug not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findBySlug('unknown-slug');
			expect(result).toBeNull();
		});
	});

	describe('findAll', () => {
		it('should return paginated posts with filters and search', async () => {
			mockExec
				.mockResolvedValueOnce([mockBlogPostDoc])
				.mockResolvedValueOnce(1);

			const result = await repository.findAll(
				{
					status: BlogPostStatus.PUBLISHED,
					authorId: mockAuthorId,
					tag: 'Guitar',
					search: 'masterclass',
				},
				1,
				10,
				'publishedAt',
				'desc',
			);

			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});
	});

	describe('update', () => {
		it('should return null if ID is invalid', async () => {
			const result = await repository.update('invalid-id', {
				title: 'New Title',
			});
			expect(result).toBeNull();
		});

		it('should update and return post', async () => {
			mockExec.mockResolvedValue({
				...mockBlogPostDoc,
				title: 'Updated Title',
			});

			const result = await repository.update(mockPostId, {
				title: 'Updated Title',
			});

			expect(result?.title).toBe('Updated Title');
		});
	});

	describe('delete', () => {
		it('should return false if ID is invalid', async () => {
			const result = await repository.delete('invalid-id');
			expect(result).toBe(false);
		});

		it('should delete post and return true', async () => {
			mockExec.mockResolvedValue(mockBlogPostDoc);
			const result = await repository.delete(mockPostId);
			expect(result).toBe(true);
		});
	});
});
