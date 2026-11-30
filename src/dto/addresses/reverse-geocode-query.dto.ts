import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude } from 'class-validator';

export class ReverseGeocodeQueryDto {
	@ApiProperty({
		example: 4.65333,
		description: 'Latitude coordinate between -90 and 90',
	})
	@Type(() => Number)
	@IsLatitude()
	latitude!: number;

	@ApiProperty({
		example: -74.05678,
		description: 'Longitude coordinate between -180 and 180',
	})
	@Type(() => Number)
	@IsLongitude()
	longitude!: number;
}
