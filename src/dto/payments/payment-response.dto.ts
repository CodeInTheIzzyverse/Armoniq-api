import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../../enums';

export class WompiCheckoutInfoDto {
	@ApiProperty({
		description: 'Wompi public key for client integration',
		example: 'pub_test_...',
	})
	publicKey!: string;

	@ApiProperty({
		description: 'Unique payment reference',
		example: 'ARM-674b12345678-1732993200',
	})
	reference!: string;

	@ApiProperty({
		description: 'Amount in cents (e.g. 5000000 for 50,000 COP)',
		example: 5000000,
	})
	amountInCents!: number;

	@ApiProperty({
		description: 'Currency code',
		example: 'COP',
	})
	currency!: string;

	@ApiProperty({
		description: 'Calculated SHA-256 integrity signature',
		example: '371e6d15a999...',
	})
	integritySignature!: string;

	@ApiPropertyOptional({
		description: 'Redirect URL after payment completion',
		example: 'http://localhost:3000/orders/confirmation',
	})
	redirectUrl?: string;

	@ApiPropertyOptional({
		description: 'Direct checkout URL for Wompi hosted payment page',
		example:
			'https://checkout.wompi.co/p/?public-key=pub_test_...&currency=COP&amount-in-cents=5000000&reference=ARM-...',
	})
	checkoutUrl?: string;
}

export class PaymentResponseDto {
	@ApiProperty({
		description: 'Payment record ID',
		example: '507f1f77bcf86cd799439011',
	})
	id!: string;

	@ApiProperty({
		description: 'Associated Order ID',
		example: '507f1f77bcf86cd799439012',
	})
	orderId!: string;

	@ApiProperty({
		description: 'Customer User ID',
		example: '507f1f77bcf86cd799439013',
	})
	userId!: string;

	@ApiProperty({
		description: 'Payment provider',
		enum: PaymentProvider,
		example: PaymentProvider.WOMPI,
	})
	provider!: PaymentProvider;

	@ApiProperty({
		description: 'Payment method type',
		enum: PaymentMethodType,
		example: PaymentMethodType.CARD,
	})
	method!: PaymentMethodType;

	@ApiProperty({
		description: 'Payment amount',
		example: 50000,
	})
	amount!: number;

	@ApiProperty({
		description: 'Currency code',
		example: 'COP',
	})
	currency!: string;

	@ApiProperty({
		description: 'Payment status',
		enum: PaymentStatusType,
		example: PaymentStatusType.PENDING,
	})
	status!: PaymentStatusType;

	@ApiPropertyOptional({
		description: 'External gateway transaction ID',
		example: '12345-1732993200-12345',
	})
	transactionId?: string;

	@ApiProperty({
		description: 'Payment reference',
		example: 'ARM-674b12345678-1732993200',
	})
	reference!: string;

	@ApiPropertyOptional({
		description: 'Timestamp when payment was confirmed',
		example: '2026-11-30T14:00:00.000Z',
	})
	paidAt?: Date;

	@ApiPropertyOptional({
		description: 'Wompi specific checkout payload for frontend widget',
		type: WompiCheckoutInfoDto,
	})
	wompiCheckout?: WompiCheckoutInfoDto;

	@ApiPropertyOptional({
		description: 'Payment instructions for offline or COD payments',
		example:
			'Cash on delivery: Please have the exact amount ready upon delivery.',
	})
	instructions?: string;

	@ApiProperty({
		description: 'Creation timestamp',
		example: '2026-11-30T14:00:00.000Z',
	})
	createdAt!: Date;

	@ApiProperty({
		description: 'Last update timestamp',
		example: '2026-11-30T14:00:00.000Z',
	})
	updatedAt!: Date;
}
