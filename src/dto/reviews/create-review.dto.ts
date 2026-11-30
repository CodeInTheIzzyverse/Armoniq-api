import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Max,
	MaxLength,
	Min,
} from 'class-validator';

export class CreateReviewDto {
	@ApiProperty({
		description: 'Rating from 1 to 5 stars',
		example: 5,
		minimum: 1,
		maximum: 5,
	})
	@IsInt()
	@Min(1)
	@Max(5)
	rating!: number;

	@ApiProperty({
		description: 'Review headline / summary',
		example: 'Outstanding instrument, worth every penny!',
		maxLength: 100,
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	title!: string;

	@ApiPropertyOptional({
		description: 'Detailed review comment / feedback',
		example:
			'The tone is rich and warm, fretwork is immaculate, and tuning stability is rock-solid.',
	})
	@IsOptional()
	@IsString()
	comment?: string;
}
