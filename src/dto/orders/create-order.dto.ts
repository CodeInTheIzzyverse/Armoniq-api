import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsEnum,
	IsMongoId,
	IsOptional,
	IsString,
	MaxLength,
	ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../enums';
import { AddressSnapshotDto } from './address-snapshot.dto';

export class CreateOrderDto {
	@ApiPropertyOptional({
		example: '507f1f77bcf86cd799439011',
		description: 'ID of an existing saved customer address',
	})
	@IsOptional()
	@IsMongoId()
	shippingAddressId?: string;

	@ApiPropertyOptional({
		type: AddressSnapshotDto,
		description: 'Inline shipping address details if not using a saved ID',
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => AddressSnapshotDto)
	shippingAddress?: AddressSnapshotDto;

	@ApiProperty({
		enum: PaymentMethod,
		example: PaymentMethod.CASH_ON_DELIVERY,
		description: 'Selected payment method',
	})
	@IsEnum(PaymentMethod)
	paymentMethod!: PaymentMethod;

	@ApiPropertyOptional({
		example: 'Please ring the buzzer for Apt 501',
		description: 'Optional delivery instructions or notes',
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	notes?: string;
}
