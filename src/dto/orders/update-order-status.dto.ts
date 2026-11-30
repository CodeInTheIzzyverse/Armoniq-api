import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { OrderStatus } from '../../enums';

export class UpdateOrderStatusDto {
	@ApiProperty({
		enum: OrderStatus,
		example: OrderStatus.PROCESSING,
		description: 'New order status transition',
	})
	@IsEnum(OrderStatus)
	status!: OrderStatus;

	@ApiPropertyOptional({
		example: 'Order verified and packed by warehouse team',
		description: 'Optional status change note or reason',
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	notes?: string;
}
