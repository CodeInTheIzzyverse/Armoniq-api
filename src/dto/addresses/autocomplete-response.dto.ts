import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AutocompletePredictionDto {
	@ApiProperty({
		example: 'ChIJb6e9pAiaP44R_5Uo1234567',
		description: 'Unique Google Maps Place ID',
	})
	placeId!: string;

	@ApiProperty({
		example: 'Carrera 15 # 85-30, Bogotá, Colombia',
		description: 'Full human-readable description of the place prediction',
	})
	description!: string;

	@ApiProperty({
		example: 'Carrera 15 # 85-30',
		description: 'Main text highlighting the street/specific place',
	})
	mainText!: string;

	@ApiPropertyOptional({
		example: 'Bogotá, Colombia',
		description: 'Secondary text indicating city, state, or country',
	})
	secondaryText?: string;
}

export class AutocompleteResponseDto {
	@ApiProperty({
		type: [AutocompletePredictionDto],
		description: 'List of autocomplete place predictions',
	})
	predictions!: AutocompletePredictionDto[];
}
