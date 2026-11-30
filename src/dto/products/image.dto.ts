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

	@ApiProperty({ example: 'armoniq/fender-strat' })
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
}
