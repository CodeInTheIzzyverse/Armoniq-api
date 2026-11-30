import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsEnum,
	IsIn,
	IsInt,
	IsMongoId,
	IsOptional,
	IsString,
	Min,
} from 'class-validator';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../enums';

export class OrdersQueryDto {
	@ApiPropertyOptional({ example: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page: number = 1;

	@ApiPropertyOptional({ example: 10, default: 10 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	limit: number = 10;

	@ApiPropertyOptional({ enum: OrderStatus })
	@IsOptional()
	@IsEnum(OrderStatus)
	status?: OrderStatus;

	@ApiPropertyOptional({ enum: PaymentStatus })
	@IsOptional()
	@IsEnum(PaymentStatus)
	paymentStatus?: PaymentStatus;

	@ApiPropertyOptional({ enum: PaymentMethod })
	@IsOptional()
	@IsEnum(PaymentMethod)
	paymentMethod?: PaymentMethod;

	@ApiPropertyOptional({
		example: '507f1f77bcf86cd799439099',
		description: 'Filter orders by customer user ID',
	})
	@IsOptional()
	@IsMongoId()
	userId?: string;

	@ApiPropertyOptional({
		example: 'TRK-982347102',
		description: 'Search by tracking number or order ID',
	})
	@IsOptional()
	@IsString()
	search?: string;

	@ApiPropertyOptional({
		enum: ['createdAt', 'total', 'status'],
		default: 'createdAt',
	})
	@IsOptional()
	@IsIn(['createdAt', 'total', 'status'])
	sortBy: 'createdAt' | 'total' | 'status' = 'createdAt';

	@ApiPropertyOptional({
		enum: ['asc', 'desc'],
		default: 'desc',
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder: 'asc' | 'desc' = 'desc';
}
