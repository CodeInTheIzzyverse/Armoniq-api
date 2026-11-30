import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsArray,
	IsBoolean,
	IsMongoId,
	IsNotEmpty,
	IsNumber,
	IsObject,
	IsOptional,
	IsString,
	MaxLength,
	Min,
	ValidateNested,
} from 'class-validator';
import { ProductImageDto } from './image.dto';

export class CreateProductDto {
	@ApiProperty({
		example: 'Fender Player Stratocaster',
		description: 'Product name',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(200)
	name!: string;

	@ApiPropertyOptional({
		example:
			'The inspiring sound of a Stratocaster is one of the foundations of Fender.',
		description: 'Detailed product description',
	})
	@IsOptional()
	@IsString()
	description?: string;

	@ApiProperty({
		example: 849.99,
		description: 'Price in USD/currency units',
	})
	@IsNumber()
	@Min(0, { message: 'Price must be a positive number' })
	price!: number;

	@ApiProperty({ example: 15, description: 'Available stock quantity' })
	@IsNumber()
	@Min(0, { message: 'Stock must be greater than or equal to 0' })
	stock!: number;

	@ApiProperty({
		example: '60d0fe4f5311236168a109ca',
		description: 'Parent category ID',
	})
	@IsMongoId({ message: 'categoryId must be a valid MongoDB ObjectId' })
	@IsNotEmpty()
	categoryId!: string;

	@ApiPropertyOptional({
		example: '60d0fe4f5311236168a109cb',
		description: 'Optional subcategory ID',
	})
	@IsOptional()
	@IsMongoId({ message: 'subcategoryId must be a valid MongoDB ObjectId' })
	subcategoryId?: string;

	@ApiPropertyOptional({
		type: [ProductImageDto],
		description: 'Product images',
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ProductImageDto)
	images?: ProductImageDto[];

	@ApiPropertyOptional({
		example: { brand: 'Fender', color: '3-Color Sunburst', frets: 22 },
		description: 'Key-value specifications object',
	})
	@IsOptional()
	@IsObject()
	specifications?: Record<string, unknown>;

	@ApiPropertyOptional({
		example: false,
		description: 'Whether product is featured on homepage / promotions',
		default: false,
	})
	@IsOptional()
	@IsBoolean()
	isFeatured?: boolean;

	@ApiPropertyOptional({
		example: true,
		description: 'Whether product is active in the catalog',
		default: true,
	})
	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
