import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsBoolean,
	IsEnum,
	IsIn,
	IsMongoId,
	IsNumber,
	IsOptional,
	IsString,
	Min,
} from 'class-validator';

export enum ProductSortBy {
	PRICE = 'price',
	RATING = 'rating',
	NAME = 'name',
	CREATED_AT = 'createdAt',
}

export enum SortOrder {
	ASC = 'asc',
	DESC = 'desc',
}

export class ProductsQueryDto {
	@ApiPropertyOptional({ example: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(1)
	page: number = 1;

	@ApiPropertyOptional({ example: 10, default: 10 })
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(1)
	limit: number = 10;

	@ApiPropertyOptional({
		example: 'stratocaster',
		description: 'Search keyword matching product name or description',
	})
	@IsOptional()
	@IsString()
	search?: string;

	@ApiPropertyOptional({
		example: '60d0fe4f5311236168a109ca',
		description: 'Filter by category ID',
	})
	@IsOptional()
	@IsMongoId()
	categoryId?: string;

	@ApiPropertyOptional({
		example: '60d0fe4f5311236168a109cb',
		description: 'Filter by subcategory ID',
	})
	@IsOptional()
	@IsMongoId()
	subcategoryId?: string;

	@ApiPropertyOptional({ example: 100, description: 'Minimum price filter' })
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(0)
	minPrice?: number;

	@ApiPropertyOptional({ example: 1500, description: 'Maximum price filter' })
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(0)
	maxPrice?: number;

	@ApiPropertyOptional({
		example: 4,
		description: 'Minimum average rating (1 to 5)',
	})
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(0)
	minRating?: number;

	@ApiPropertyOptional({
		example: true,
		description: 'Filter only in-stock products (stock > 0)',
	})
	@IsOptional()
	@Type(() => Boolean)
	@IsBoolean()
	inStock?: boolean;

	@ApiPropertyOptional({
		example: true,
		description: 'Filter only featured products',
	})
	@IsOptional()
	@Type(() => Boolean)
	@IsBoolean()
	isFeatured?: boolean;

	@ApiPropertyOptional({
		example: true,
		description:
			'Filter by active status (defaults to true for storefront)',
	})
	@IsOptional()
	@Type(() => Boolean)
	@IsBoolean()
	isActive?: boolean;

	@ApiPropertyOptional({
		enum: ProductSortBy,
		default: ProductSortBy.CREATED_AT,
	})
	@IsOptional()
	@IsEnum(ProductSortBy)
	sortBy?: ProductSortBy = ProductSortBy.CREATED_AT;

	@ApiPropertyOptional({ enum: SortOrder, default: SortOrder.DESC })
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder?: SortOrder = SortOrder.DESC;
}
