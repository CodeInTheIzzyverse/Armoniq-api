import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ValidateAddressDto {
	@ApiProperty({
		example: 'Calle 100 # 15-20, Bogotá, Colombia',
		description: 'Full address or street line to validate',
	})
	@IsString()
	@IsNotEmpty()
	address!: string;

	@ApiPropertyOptional({ example: 'Bogotá' })
	@IsOptional()
	@IsString()
	city?: string;

	@ApiPropertyOptional({ example: 'Cundinamarca' })
	@IsOptional()
	@IsString()
	state?: string;

	@ApiPropertyOptional({ example: 'Colombia' })
	@IsOptional()
	@IsString()
	country?: string;

	@ApiPropertyOptional({ example: '110111' })
	@IsOptional()
	@IsString()
	postalCode?: string;

	@ApiPropertyOptional({
		example: 4.6723,
		description: 'Latitude for coordinate-based address validation',
	})
	@IsOptional()
	latitude?: number;

	@ApiPropertyOptional({
		example: -74.0561,
		description: 'Longitude for coordinate-based address validation',
	})
	@IsOptional()
	longitude?: number;
}
