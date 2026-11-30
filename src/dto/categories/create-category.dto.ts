import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsBoolean,
	IsNotEmpty,
	IsOptional,
	IsString,
	MaxLength,
} from 'class-validator';

export class CreateCategoryDto {
	@ApiProperty({ example: 'Guitars', description: 'Category name' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	name!: string;

	@ApiPropertyOptional({
		example: 'Electric, acoustic, and classical guitars',
		description: 'Category description',
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	description?: string;

	@ApiPropertyOptional({
		example: 'https://example.com/images/guitars.jpg',
		description: 'Category banner/thumbnail image URL',
	})
	@IsOptional()
	@IsString()
	image?: string;

	@ApiPropertyOptional({
		example: true,
		description: 'Whether the category is active',
		default: true,
	})
	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
