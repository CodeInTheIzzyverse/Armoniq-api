import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BannerResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: 'Black Friday Super Sale' })
	title!: string;

	@ApiPropertyOptional({
		example: 'Up to 40% off on premium electric guitars',
	})
	description?: string;

	@ApiProperty({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/banners/sale.jpg',
	})
	image!: string;

	@ApiPropertyOptional({ example: '/products?category=guitars' })
	link?: string;

	@ApiProperty({ example: 1, default: 0 })
	position!: number;

	@ApiProperty({ example: true })
	isActive!: boolean;

	@ApiPropertyOptional({ example: '2026-11-01T00:00:00.000Z' })
	startAt?: Date;

	@ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
	endAt?: Date;

	@ApiProperty({ example: '2026-11-30T14:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T14:00:00.000Z' })
	updatedAt!: Date;
}
