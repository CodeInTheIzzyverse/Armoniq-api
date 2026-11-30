import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import {
	BlogPostResponseDto,
	BlogPostsQueryDto,
	CreateBlogPostDto,
	UpdateBlogPostDto,
} from '../dto/blog';
import { BlogPostsService } from '../services/blog-posts.service';

@ApiTags('Blog')
@Controller(API_ROUTES.BLOG.BASE)
export class BlogPostsController {
	constructor(private readonly blogPostsService: BlogPostsService) {}

	@Get()
	@ApiOperation({
		summary: 'Get published blog posts (Public storefront feed)',
		description:
			'Retrieve published blog articles with search, tagging, and pagination.',
	})
	@ApiResponse({
		status: 200,
		description: 'Paginated list of published articles',
		type: PaginatedResponseDto<BlogPostResponseDto>,
	})
	async getPublishedPosts(
		@Query() query: BlogPostsQueryDto,
	): Promise<PaginatedResponseDto<BlogPostResponseDto>> {
		return this.blogPostsService.getPublishedPosts(query);
	}

	@Get('admin')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Get all blog posts (Admin dashboard)',
		description:
			'Retrieve all blog posts including drafts and archived articles with admin filters.',
	})
	@ApiResponse({
		status: 200,
		description: 'Paginated list of articles for admin management',
		type: PaginatedResponseDto<BlogPostResponseDto>,
	})
	async getAdminPosts(
		@Query() query: BlogPostsQueryDto,
	): Promise<PaginatedResponseDto<BlogPostResponseDto>> {
		return this.blogPostsService.getAdminPosts(query);
	}

	@Get(':slug')
	@ApiOperation({
		summary: 'Get blog post by slug or ID',
		description:
			'Retrieve single blog post details including rich content and author information.',
	})
	@ApiParam({ name: 'slug', description: 'Article slug or MongoDB ID' })
	@ApiResponse({
		status: 200,
		description: 'Blog post details',
		type: BlogPostResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Blog post not found',
		type: ApiErrorResponse,
	})
	async getPostBySlug(
		@Param('slug') slug: string,
	): Promise<BlogPostResponseDto> {
		return this.blogPostsService.getPostBySlug(slug);
	}

	@Post()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Create a new blog post (Admin only)',
		description:
			'Creates a new blog post with title, slug, cover image, status, tags, and WordPress-style SEO metadata.',
	})
	@ApiResponse({
		status: 201,
		description: 'Blog post created successfully',
		type: BlogPostResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Validation error',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 409,
		description: 'Slug conflict',
		type: ApiErrorResponse,
	})
	async createPost(
		@CurrentUser('id') authorId: string,
		@Body() dto: CreateBlogPostDto,
	): Promise<BlogPostResponseDto> {
		return this.blogPostsService.createPost(authorId, dto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update blog post by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Blog post ID' })
	@ApiResponse({
		status: 200,
		description: 'Blog post updated successfully',
		type: BlogPostResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Blog post not found',
		type: ApiErrorResponse,
	})
	async updatePost(
		@Param('id') id: string,
		@Body() dto: UpdateBlogPostDto,
	): Promise<BlogPostResponseDto> {
		return this.blogPostsService.updatePost(id, dto);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Delete blog post by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Blog post ID' })
	@ApiResponse({
		status: 204,
		description: 'Blog post deleted successfully',
	})
	@ApiResponse({
		status: 404,
		description: 'Blog post not found',
		type: ApiErrorResponse,
	})
	async deletePost(@Param('id') id: string): Promise<void> {
		return this.blogPostsService.deletePost(id);
	}
}
