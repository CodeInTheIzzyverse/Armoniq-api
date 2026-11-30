import { ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsInt,
	IsOptional,
	IsString,
	Max,
	MaxLength,
	Min,
} from 'class-validator';

export class UpdateReviewDto {
	@ApiPropertyOptional({
		description: 'Updated rating from 1 to 5 stars',
		example: 4,
		minimum: 1,
		maximum: 5,
	})
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(5)
	rating?: number;

	@ApiPropertyOptional({
		description: 'Updated review title',
		example: 'Still loving it after 6 months of daily use',
		maxLength: 100,
	})
	@IsOptional()
	@IsString()
	@MaxLength(100)
	title?: string;

	@ApiPropertyOptional({
		description: 'Updated review comment',
		example:
			'Updated: Still in love with the sound, changed strings to coated 10s.',
	})
	@IsOptional()
	@IsString()
	comment?: string;
}
