import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class InitiatePaymentDto {
	@ApiProperty({
		description: 'Order ID to initiate payment for',
		example: '507f1f77bcf86cd799439011',
	})
	@IsMongoId({ message: 'Invalid order ID format' })
	@IsNotEmpty({ message: 'Order ID is required' })
	orderId!: string;

	@ApiPropertyOptional({
		description:
			'Frontend redirect URL after completing payment in gateway',
		example: 'http://localhost:3000/orders/confirmation',
	})
	@IsString()
	@IsOptional()
	redirectUrl?: string;
}
