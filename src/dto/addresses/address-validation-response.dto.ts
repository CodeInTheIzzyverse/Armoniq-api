import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddressNormalizedComponentsDto {
	@ApiPropertyOptional({ example: 'Calle 100 # 15-20' })
	street?: string;

	@ApiPropertyOptional({ example: 'Bogotá' })
	city?: string;

	@ApiPropertyOptional({ example: 'Bogota' })
	state?: string;

	@ApiPropertyOptional({ example: 'Colombia' })
	country?: string;

	@ApiPropertyOptional({ example: '110111' })
	postalCode?: string;
}

export class AddressValidationResponseDto {
	@ApiProperty({ example: true, description: 'Whether the address is valid' })
	isValid!: boolean;

	@ApiPropertyOptional({
		example: 'Cl. 100 #15-20, Bogotá, Colombia',
		description: 'Normalized formatted address returned by geocoding',
	})
	formattedAddress?: string;

	@ApiPropertyOptional({ example: 4.68541 })
	latitude?: number;

	@ApiPropertyOptional({ example: -74.05372 })
	longitude?: number;

	@ApiPropertyOptional({
		description: 'Structured address components',
		type: AddressNormalizedComponentsDto,
	})
	components?: AddressNormalizedComponentsDto;

	@ApiPropertyOptional({
		example: 'Address validated successfully',
		description: 'Informational message or reason if invalid',
	})
	message?: string;
}
