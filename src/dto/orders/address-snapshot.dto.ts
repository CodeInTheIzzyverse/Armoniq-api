import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	MaxLength,
} from 'class-validator';

export class AddressSnapshotDto {
	@ApiProperty({ example: 'Home' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	name!: string;

	@ApiProperty({ example: 'Calle 100 #15-20' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(255)
	address!: string;

	@ApiPropertyOptional({ example: 'Apt 501, Torre 2' })
	@IsOptional()
	@IsString()
	@MaxLength(255)
	details?: string;

	@ApiProperty({ example: 'Bogotá' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	city!: string;

	@ApiProperty({ example: 'Cundinamarca' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	state!: string;

	@ApiProperty({ example: 'Colombia' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	country!: string;

	@ApiPropertyOptional({ example: '110221' })
	@IsOptional()
	@IsString()
	@MaxLength(20)
	postalCode?: string;

	@ApiPropertyOptional({ example: 4.68541 })
	@IsOptional()
	@IsNumber()
	latitude?: number;

	@ApiPropertyOptional({ example: -74.05372 })
	@IsOptional()
	@IsNumber()
	longitude?: number;
}
