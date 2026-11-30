import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class AutocompleteQueryDto {
	@ApiProperty({
		example: 'Carrera 15 # 85',
		description: 'Text string on which to search for address suggestions',
	})
	@IsString()
	@IsNotEmpty()
	@MinLength(2)
	input!: string;

	@ApiPropertyOptional({
		example: '12345678-abcd-ef01-2345-6789abcdef01',
		description:
			'Unique session token for grouping billing of autocomplete requests',
	})
	@IsOptional()
	@IsString()
	sessionToken?: string;

	@ApiPropertyOptional({
		example: 'co',
		description:
			'Two-letter ISO 3166-1 Alpha-2 country code to restrict results',
		default: 'co',
	})
	@IsOptional()
	@IsString()
	country?: string = 'co';
}
