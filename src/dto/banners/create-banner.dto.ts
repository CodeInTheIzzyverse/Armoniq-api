import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsBoolean,
	IsDateString,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Min,
} from 'class-validator';

export class CreateBannerDto {
	@ApiProperty({
		description: 'Banner headline or title',
		example: 'Black Friday Super Sale',
	})
	@IsString()
	@IsNotEmpty({ message: 'Title is required' })
	title!: string;

	@ApiPropertyOptional({
		description: 'Banner subtitle or description',
		example: 'Up to 40% off on premium electric guitars and synthesizers',
	})
	@IsString()
	@IsOptional()
	description?: string;

	@ApiProperty({
		description: 'Banner image URL',
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/banners/sale.jpg',
	})
	@IsString()
	@IsNotEmpty({ message: 'Image URL is required' })
	image!: string;

	@ApiPropertyOptional({
		description: 'Destination URL when clicked',
		example: '/products?category=guitars',
	})
	@IsString()
	@IsOptional()
	link?: string;

	@ApiPropertyOptional({
		description: 'Display order / position',
		example: 1,
		default: 0,
	})
	@IsInt()
	@Min(0)
	@IsOptional()
	position?: number;

	@ApiPropertyOptional({
		description: 'Whether the banner is active',
		example: true,
		default: true,
	})
	@IsBoolean()
	@IsOptional()
	isActive?: boolean;

	@ApiPropertyOptional({
		description: 'Publication start date',
		example: '2026-11-01T00:00:00.000Z',
	})
	@IsDateString()
	@IsOptional()
	startAt?: string;

	@ApiPropertyOptional({
		description: 'Publication expiration date',
		example: '2026-12-31T23:59:59.000Z',
	})
	@IsDateString()
	@IsOptional()
	endAt?: string;
}
