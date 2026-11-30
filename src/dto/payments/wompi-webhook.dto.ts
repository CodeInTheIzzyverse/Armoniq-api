import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsArray,
	IsNotEmpty,
	IsNumber,
	IsObject,
	IsOptional,
	IsString,
	ValidateNested,
} from 'class-validator';

export class WompiWebhookTransactionDto {
	@ApiProperty({ description: 'Wompi transaction ID' })
	@IsString()
	@IsNotEmpty()
	id!: string;

	@ApiProperty({ description: 'Amount in cents' })
	@IsNumber()
	amount_in_cents!: number;

	@ApiProperty({ description: 'Payment reference' })
	@IsString()
	@IsNotEmpty()
	reference!: string;

	@ApiPropertyOptional({ description: 'Customer email' })
	@IsString()
	@IsOptional()
	customer_email?: string;

	@ApiProperty({ description: 'Currency code' })
	@IsString()
	@IsNotEmpty()
	currency!: string;

	@ApiPropertyOptional({
		description: 'Payment method type (CARD, NEQUI, PSE, etc.)',
	})
	@IsString()
	@IsOptional()
	payment_method_type?: string;

	@ApiProperty({
		description:
			'Transaction status (APPROVED, DECLINED, VOIDED, ERROR, PENDING)',
	})
	@IsString()
	@IsNotEmpty()
	status!: string;

	@ApiPropertyOptional({ description: 'Status message if declined' })
	@IsString()
	@IsOptional()
	status_message?: string | null;

	@ApiPropertyOptional({ description: 'Shipping address object' })
	@IsOptional()
	shipping_address?: Record<string, unknown> | null;

	@ApiPropertyOptional({ description: 'Redirect URL' })
	@IsString()
	@IsOptional()
	redirect_url?: string | null;

	@ApiPropertyOptional({
		description: 'Payment link ID if initiated via link',
	})
	@IsString()
	@IsOptional()
	payment_link_id?: string | null;

	@ApiPropertyOptional({ description: 'Payment source ID' })
	@IsString()
	@IsOptional()
	payment_source_id?: string | null;
}

export class WompiWebhookDataDto {
	@ApiProperty({ description: 'Transaction details object' })
	@IsObject()
	@ValidateNested()
	@Type(() => WompiWebhookTransactionDto)
	transaction!: WompiWebhookTransactionDto;
}

export class WompiWebhookSignatureDto {
	@ApiProperty({
		description: 'Array of property paths included in signature hash',
		example: [
			'transaction.id',
			'transaction.status',
			'transaction.amount_in_cents',
		],
	})
	@IsArray()
	@IsString({ each: true })
	properties!: string[];

	@ApiProperty({
		description: 'Calculated SHA-256 signature checksum',
	})
	@IsString()
	@IsNotEmpty()
	checksum!: string;
}

export class WompiWebhookPayloadDto {
	@ApiProperty({
		description: 'Event type (e.g. transaction.updated)',
		example: 'transaction.updated',
	})
	@IsString()
	@IsNotEmpty()
	event!: string;

	@ApiProperty({ description: 'Event data container' })
	@IsObject()
	@ValidateNested()
	@Type(() => WompiWebhookDataDto)
	data!: WompiWebhookDataDto;

	@ApiProperty({
		description: 'ISO 8601 timestamp when event was sent',
		example: '2026-11-30T14:00:00.000Z',
	})
	@IsString()
	@IsNotEmpty()
	sent_at!: string;

	@ApiProperty({
		description: 'Unix timestamp in seconds',
		example: 1732993200,
	})
	@IsNumber()
	timestamp!: number;

	@ApiProperty({ description: 'Event signature metadata' })
	@IsObject()
	@ValidateNested()
	@Type(() => WompiWebhookSignatureDto)
	signature!: WompiWebhookSignatureDto;

	@ApiPropertyOptional({
		description: 'Wompi environment (test or prod)',
		example: 'test',
	})
	@IsString()
	@IsOptional()
	environment?: string;
}
