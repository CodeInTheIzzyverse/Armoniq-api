import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class ProductImageDto {
	@ApiProperty({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/fender-strat.jpg',
	})
	@IsString()
	@IsNotEmpty()
	url!: string;

	@ApiProperty({ example: 'armoniq/products/fender-strat' })
	@IsString()
	@IsNotEmpty()
	publicId!: string;

	@ApiPropertyOptional({ example: 'Fender Stratocaster Sunburst front view' })
	@IsOptional()
	@IsString()
	alt?: string;

	@ApiProperty({ example: 0, description: 'Display order index' })
	@IsNumber()
	order!: number;

	@ApiPropertyOptional({
		example: 1200,
		description: 'Image width in pixels',
	})
	@IsOptional()
	@IsNumber()
	width?: number;

	@ApiPropertyOptional({
		example: 800,
		description: 'Image height in pixels',
	})
	@IsOptional()
	@IsNumber()
	height?: number;

	@ApiPropertyOptional({ example: 'webp', description: 'Image file format' })
	@IsOptional()
	@IsString()
	format?: string;

	@ApiPropertyOptional({
		example: 124500,
		description: 'Image file size in bytes',
	})
	@IsOptional()
	@IsNumber()
	bytes?: number;
}
