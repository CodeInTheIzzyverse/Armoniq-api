import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressNormalizedComponentsDto } from './address-validation-response.dto';

export class PlaceDetailsResponseDto {
	@ApiProperty({
		example: 'ChIJb6e9pAiaP44R_5Uo1234567',
		description: 'Unique Google Maps Place ID',
	})
	placeId!: string;

	@ApiProperty({
		example: 'Carrera 15 #85-30, Bogotá, Colombia',
		description: 'Formatted and normalized address from Place Details',
	})
	formattedAddress!: string;

	@ApiProperty({ example: 4.6723, description: 'Latitude coordinate' })
	latitude!: number;

	@ApiProperty({ example: -74.0561, description: 'Longitude coordinate' })
	longitude!: number;

	@ApiPropertyOptional({
		description: 'Structured address components',
		type: AddressNormalizedComponentsDto,
	})
	components?: AddressNormalizedComponentsDto;
}
