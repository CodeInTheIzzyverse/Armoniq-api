import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class GeocodeQueryDto {
	@ApiProperty({
		example: 'Carrera 7 # 71-21, Bogotá, Colombia',
		description: 'Address text to geocode into coordinates',
	})
	@IsString()
	@IsNotEmpty()
	address!: string;

	@ApiPropertyOptional({
		example: 'co',
		description: 'Two-letter ccTLD region code to bias results (e.g. co)',
	})
	@IsOptional()
	@IsString()
	region?: string;
}
