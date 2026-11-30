import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsBoolean,
	IsMongoId,
	IsNotEmpty,
	IsOptional,
	IsString,
	MaxLength,
} from 'class-validator';

export class CreateSubcategoryDto {
	@ApiProperty({
		example: 'Electric Guitars',
		description: 'Subcategory name',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	name!: string;

	@ApiProperty({
		example: '60d0fe4f5311236168a109ca',
		description: 'Parent category ID',
	})
	@IsMongoId({ message: 'categoryId must be a valid MongoDB ObjectId' })
	@IsNotEmpty()
	categoryId!: string;

	@ApiPropertyOptional({
		example: 'Solid body, hollow body, and semi-hollow electric guitars',
		description: 'Subcategory description',
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	description?: string;

	@ApiPropertyOptional({
		example: 'https://example.com/images/electric-guitars.jpg',
		description: 'Subcategory image URL',
	})
	@IsOptional()
	@IsString()
	image?: string;

	@ApiPropertyOptional({
		example: true,
		description: 'Whether the subcategory is active',
		default: true,
	})
	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
