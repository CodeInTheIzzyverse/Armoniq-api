import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../enums';
import { AddressSnapshotDto } from './address-snapshot.dto';

export class OrderItemResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;

	@ApiProperty({ example: 'Fender Stratocaster American Professional II' })
	name!: string;

	@ApiProperty({ example: 1499.99 })
	price!: number;

	@ApiProperty({ example: 1 })
	quantity!: number;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/fender-strat.jpg',
	})
	image?: string;

	@ApiProperty({ example: 1499.99 })
	subtotal!: number;
}

export class OrderCustomerDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	id!: string;

	@ApiProperty({ example: 'John' })
	firstName!: string;

	@ApiProperty({ example: 'Doe' })
	lastName!: string;

	@ApiProperty({ example: 'john.doe@example.com' })
	email!: string;

	@ApiPropertyOptional({ example: '+573001234567' })
	phone?: string;
}

export class OrderResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439077' })
	id!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	userId!: string;

	@ApiPropertyOptional({ type: OrderCustomerDto })
	customer?: OrderCustomerDto;

	@ApiProperty({ type: [OrderItemResponseDto] })
	items!: OrderItemResponseDto[];

	@ApiProperty({ example: 1499.99 })
	subtotal!: number;

	@ApiProperty({ example: 0 })
	shippingCost!: number;

	@ApiProperty({ example: 1499.99 })
	total!: number;

	@ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
	status!: OrderStatus;

	@ApiProperty({
		enum: PaymentMethod,
		example: PaymentMethod.CASH_ON_DELIVERY,
	})
	paymentMethod!: PaymentMethod;

	@ApiProperty({ enum: PaymentStatus, example: PaymentStatus.PENDING })
	paymentStatus!: PaymentStatus;

	@ApiProperty({ type: AddressSnapshotDto })
	shippingAddress!: AddressSnapshotDto;

	@ApiPropertyOptional({ example: 'TRK-982347102' })
	trackingNumber?: string;

	@ApiPropertyOptional({ example: 'DHL Express' })
	shippingCarrier?: string;

	@ApiPropertyOptional({ example: 'Please call upon arrival' })
	notes?: string;

	@ApiPropertyOptional({ example: 'Customer requested cancellation' })
	cancelledReason?: string;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	updatedAt!: Date;
}
