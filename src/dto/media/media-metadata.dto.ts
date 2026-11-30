import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MediaMetadataDto {
	@ApiProperty({
		description: 'Cloudinary public identifier',
		example: 'armoniq/products/fender-strat',
	})
	publicId!: string;

	@ApiProperty({
		description: 'HTTP or HTTPS asset URL',
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/armoniq/products/fender-strat.jpg',
	})
	url!: string;

	@ApiPropertyOptional({
		description: 'Secure HTTPS asset URL',
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/armoniq/products/fender-strat.jpg',
	})
	secureUrl?: string;

	@ApiPropertyOptional({
		description: 'File format (jpg, png, webp, etc.)',
		example: 'webp',
	})
	format?: string;

	@ApiPropertyOptional({
		description: 'Image width in pixels',
		example: 1200,
	})
	width?: number;

	@ApiPropertyOptional({
		description: 'Image height in pixels',
		example: 800,
	})
	height?: number;

	@ApiPropertyOptional({
		description: 'File size in bytes',
		example: 145000,
	})
	bytes?: number;

	@ApiPropertyOptional({
		description: 'Resource type',
		example: 'image',
	})
	resourceType?: string;

	@ApiPropertyOptional({
		description: 'Alternative accessibility text',
		example: 'Fender Stratocaster Sunburst front view',
	})
	alt?: string;

	@ApiPropertyOptional({
		description: 'Display order in gallery or list',
		example: 0,
	})
	order?: number;

	@ApiPropertyOptional({
		description: 'Cloudinary creation timestamp',
		example: '2026-11-30T12:00:00Z',
	})
	createdAt?: string;
}
