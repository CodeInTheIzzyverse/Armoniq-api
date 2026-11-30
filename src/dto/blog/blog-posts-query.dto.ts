import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { BlogPostStatus } from '../../enums';

export class BlogPostsQueryDto {
	@ApiPropertyOptional({
		enum: BlogPostStatus,
		description: 'Filter by post status',
	})
	@IsEnum(BlogPostStatus)
	@IsOptional()
	status?: BlogPostStatus;

	@ApiPropertyOptional({ description: 'Filter by author ID' })
	@IsString()
	@IsOptional()
	authorId?: string;

	@ApiPropertyOptional({ description: 'Filter by tag name' })
	@IsString()
	@IsOptional()
	tag?: string;

	@ApiPropertyOptional({
		description: 'Full-text search on title, content, or excerpt',
	})
	@IsString()
	@IsOptional()
	search?: string;

	@ApiPropertyOptional({ default: 1, minimum: 1 })
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@IsOptional()
	page?: number = 1;

	@ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(50)
	@IsOptional()
	limit?: number = 10;

	@ApiPropertyOptional({
		enum: ['publishedAt', 'createdAt', 'title'],
		default: 'publishedAt',
	})
	@IsString()
	@IsOptional()
	sortBy?: 'publishedAt' | 'createdAt' | 'title' = 'publishedAt';

	@ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
	@IsString()
	@IsOptional()
	sortOrder?: 'asc' | 'desc' = 'desc';
}
