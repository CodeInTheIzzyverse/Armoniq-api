import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsBoolean,
	IsIn,
	IsInt,
	IsMongoId,
	IsOptional,
	Max,
	Min,
} from 'class-validator';

export class ReviewsQueryDto {
	@ApiPropertyOptional({ example: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page: number = 1;

	@ApiPropertyOptional({ example: 10, default: 10 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	limit: number = 10;

	@ApiPropertyOptional({
		example: 5,
		description: 'Filter reviews by rating value (1-5)',
		minimum: 1,
		maximum: 5,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(5)
	rating?: number;

	@ApiPropertyOptional({
		example: '507f1f77bcf86cd799439011',
		description: 'Filter reviews by product ID',
	})
	@IsOptional()
	@IsMongoId()
	productId?: string;

	@ApiPropertyOptional({
		example: true,
		description: 'Filter reviews by approval status (admin only)',
	})
	@IsOptional()
	@Type(() => Boolean)
	@IsBoolean()
	isApproved?: boolean;

	@ApiPropertyOptional({
		enum: ['createdAt', 'rating'],
		default: 'createdAt',
	})
	@IsOptional()
	@IsIn(['createdAt', 'rating'])
	sortBy: 'createdAt' | 'rating' = 'createdAt';

	@ApiPropertyOptional({
		enum: ['asc', 'desc'],
		default: 'desc',
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder: 'asc' | 'desc' = 'desc';
}
