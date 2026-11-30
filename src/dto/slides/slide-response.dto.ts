import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SlideResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: 'Craft Your Sound With Iconic Guitars' })
	title!: string;

	@ApiPropertyOptional({
		example:
			'Explore hand-crafted Fender Custom Shop and Gibson Les Paul models.',
	})
	description?: string;

	@ApiProperty({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/slides/hero-1.jpg',
	})
	image!: string;

	@ApiPropertyOptional({ example: '/products?category=guitars' })
	link?: string;

	@ApiPropertyOptional({ example: 'Explore Collection' })
	ctaText?: string;

	@ApiPropertyOptional({ example: '/products?category=guitars' })
	ctaLink?: string;

	@ApiProperty({ example: 1, default: 0 })
	order!: number;

	@ApiProperty({ example: true })
	isActive!: boolean;

	@ApiProperty({ example: '2026-11-30T14:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T14:00:00.000Z' })
	updatedAt!: Date;
}
