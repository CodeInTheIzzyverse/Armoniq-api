import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsBoolean,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	MaxLength,
} from 'class-validator';

export class CreateAddressDto {
	@ApiProperty({
		example: 'Home',
		description: 'Label or name for the address',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	name!: string;

	@ApiProperty({
		example: 'Calle 100 # 15-20',
		description: 'Street address line',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(255)
	address!: string;

	@ApiPropertyOptional({
		example: 'Apt 501, Torre 2',
		description: 'Apartment, suite, unit, or delivery instructions',
	})
	@IsOptional()
	@IsString()
	@MaxLength(255)
	details?: string;

	@ApiProperty({ example: 'Bogotá', description: 'City name' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	city!: string;

	@ApiProperty({
		example: 'Cundinamarca',
		description: 'State or department',
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	state!: string;

	@ApiProperty({ example: 'Colombia', description: 'Country name' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	country!: string;

	@ApiPropertyOptional({ example: '110111', description: 'Postal code' })
	@IsOptional()
	@IsString()
	@MaxLength(20)
	postalCode?: string;

	@ApiPropertyOptional({
		example: 4.60971,
		description: 'Latitude coordinates for Google Maps',
	})
	@IsOptional()
	@IsNumber()
	latitude?: number;

	@ApiPropertyOptional({
		example: -74.08175,
		description: 'Longitude coordinates for Google Maps',
	})
	@IsOptional()
	@IsNumber()
	longitude?: number;

	@ApiPropertyOptional({
		example: false,
		description: 'Whether this address is designated as the default',
		default: false,
	})
	@IsOptional()
	@IsBoolean()
	isDefault?: boolean;

	@ApiPropertyOptional({
		example: true,
		description:
			'Whether to validate and normalize address fields using Google Maps before saving',
		default: false,
	})
	@IsOptional()
	@IsBoolean()
	normalize?: boolean;
}
