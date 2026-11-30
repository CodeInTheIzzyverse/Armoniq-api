import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateOrderTrackingDto {
	@ApiProperty({
		example: 'TRK-982347102',
		description: 'Carrier shipping tracking code or number',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	trackingNumber!: string;

	@ApiPropertyOptional({
		example: 'DHL Express',
		description: 'Name of the shipping company or courier',
	})
	@IsOptional()
	@IsString()
	@MaxLength(100)
	shippingCarrier?: string;
}
