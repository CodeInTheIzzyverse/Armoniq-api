import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductImageDto } from './image.dto';

export class ProductResponseDto {
	@ApiProperty({ example: '60d0fe4f5311236168a109ca' })
	id!: string;

	@ApiProperty({ example: 'Fender Player Stratocaster' })
	name!: string;

	@ApiProperty({ example: 'fender-player-stratocaster' })
	slug!: string;

	@ApiPropertyOptional({
		example:
			'The inspiring sound of a Stratocaster is one of the foundations of Fender.',
	})
	description?: string;

	@ApiProperty({ example: 849.99 })
	price!: number;

	@ApiProperty({ example: 15 })
	stock!: number;

	@ApiProperty({ type: [ProductImageDto] })
	images!: ProductImageDto[];

	@ApiProperty({ example: '60d0fe4f5311236168a109cb' })
	categoryId!: string;

	@ApiPropertyOptional({ example: '60d0fe4f5311236168a109cc' })
	subcategoryId?: string;

	@ApiPropertyOptional({
		example: { brand: 'Fender', color: 'Sunburst', frets: 22 },
	})
	specifications?: Record<string, unknown>;

	@ApiProperty({ example: 4.8 })
	rating!: number;

	@ApiProperty({ example: 24 })
	reviewCount!: number;

	@ApiProperty({ example: true })
	isFeatured!: boolean;

	@ApiProperty({ example: true })
	isActive!: boolean;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	updatedAt!: Date;
}
