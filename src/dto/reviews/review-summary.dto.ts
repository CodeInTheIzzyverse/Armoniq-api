import { ApiProperty } from '@nestjs/swagger';

export class RatingDistributionDto {
	@ApiProperty({ example: 0, description: 'Number of 1-star reviews' })
	1!: number;

	@ApiProperty({ example: 1, description: 'Number of 2-star reviews' })
	2!: number;

	@ApiProperty({ example: 2, description: 'Number of 3-star reviews' })
	3!: number;

	@ApiProperty({ example: 8, description: 'Number of 4-star reviews' })
	4!: number;

	@ApiProperty({ example: 15, description: 'Number of 5-star reviews' })
	5!: number;
}

export class ReviewSummaryDto {
	@ApiProperty({ example: 4.8, description: 'Calculated average rating' })
	averageRating!: number;

	@ApiProperty({
		example: 26,
		description: 'Total number of approved reviews',
	})
	totalReviews!: number;

	@ApiProperty({
		type: RatingDistributionDto,
		description: 'Breakdown of rating counts from 1 to 5 stars',
	})
	distribution!: RatingDistributionDto;
}
