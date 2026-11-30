import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ModerateReviewDto {
	@ApiProperty({
		example: true,
		description: 'Whether the review is approved for public display',
	})
	@IsBoolean()
	isApproved!: boolean;
}
