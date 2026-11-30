import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CartItemResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;

	@ApiProperty({ example: 'Fender Stratocaster' })
	name!: string;

	@ApiProperty({ example: 'fender-stratocaster' })
	slug!: string;

	@ApiProperty({ example: 1199.99 })
	price!: number;

	@ApiProperty({ example: 2 })
	quantity!: number;

	@ApiProperty({ example: 2399.98 })
	subtotal!: number;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/fender-strat.jpg',
	})
	image?: string;

	@ApiProperty({ example: 15 })
	stock!: number;

	@ApiProperty({ example: true })
	isActive!: boolean;
}

export class CartResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439022' })
	id!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	userId!: string;

	@ApiProperty({ type: [CartItemResponseDto] })
	items!: CartItemResponseDto[];

	@ApiProperty({ example: 3, description: 'Total item units in cart' })
	totalItems!: number;

	@ApiProperty({
		example: 2599.97,
		description: 'Subtotal price for all items',
	})
	subtotal!: number;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	updatedAt!: Date;
}
