import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CartResponseDto } from './cart-response.dto';

export class CartValidationIssueDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;

	@ApiPropertyOptional({ example: 'Fender Stratocaster' })
	productName?: string;

	@ApiProperty({
		enum: [
			'OUT_OF_STOCK',
			'INSUFFICIENT_STOCK',
			'PRICE_CHANGED',
			'INACTIVE',
		],
		example: 'INSUFFICIENT_STOCK',
	})
	type!: 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK' | 'PRICE_CHANGED' | 'INACTIVE';

	@ApiProperty({ example: 'Requested quantity exceeds available stock' })
	message!: string;

	@ApiPropertyOptional({ example: 3 })
	availableStock?: number;

	@ApiPropertyOptional({ example: 1099.99 })
	oldPrice?: number;

	@ApiPropertyOptional({ example: 1199.99 })
	newPrice?: number;
}

export class CartValidationResponseDto {
	@ApiProperty({
		example: true,
		description: 'True if cart is valid for checkout',
	})
	isValid!: boolean;

	@ApiProperty({ type: [CartValidationIssueDto] })
	issues!: CartValidationIssueDto[];

	@ApiProperty({ type: CartResponseDto })
	cart!: CartResponseDto;
}
