import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsBoolean,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Min,
} from 'class-validator';

export class CreateSlideDto {
	@ApiProperty({
		description: 'Slide headline or title',
		example: 'Craft Your Sound With Iconic Guitars',
	})
	@IsString()
	@IsNotEmpty({ message: 'Title is required' })
	title!: string;

	@ApiPropertyOptional({
		description: 'Slide descriptive subtitle / text content',
		example:
			'Explore hand-crafted Fender Custom Shop and Gibson Les Paul models.',
	})
	@IsString()
	@IsOptional()
	description?: string;

	@ApiProperty({
		description: 'Slide image or media URL',
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/slides/hero-1.jpg',
	})
	@IsString()
	@IsNotEmpty({ message: 'Image URL is required' })
	image!: string;

	@ApiPropertyOptional({
		description: 'General target link for the slide',
		example: '/products?category=guitars',
	})
	@IsString()
	@IsOptional()
	link?: string;

	@ApiPropertyOptional({
		description: 'Call-To-Action button label',
		example: 'Explore Collection',
	})
	@IsString()
	@IsOptional()
	ctaText?: string;

	@ApiPropertyOptional({
		description: 'Call-To-Action button destination URL',
		example: '/products?category=guitars',
	})
	@IsString()
	@IsOptional()
	ctaLink?: string;

	@ApiPropertyOptional({
		description: 'Display order (lower numbers display first)',
		example: 1,
		default: 0,
	})
	@IsInt()
	@Min(0)
	@IsOptional()
	order?: number;

	@ApiPropertyOptional({
		description: 'Whether the slide is active',
		example: true,
		default: true,
	})
	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
