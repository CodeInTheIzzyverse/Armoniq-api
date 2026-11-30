import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewAuthorDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	id!: string;

	@ApiProperty({ example: 'John' })
	firstName!: string;

	@ApiProperty({ example: 'Doe' })
	lastName!: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/armoniq/users/avatar.jpg',
	})
	avatar?: string;
}

export class ReviewResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439044' })
	id!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	userId!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;

	@ApiProperty({ example: 5, minimum: 1, maximum: 5 })
	rating!: number;

	@ApiProperty({ example: 'Outstanding instrument, worth every penny!' })
	title!: string;

	@ApiPropertyOptional({
		example:
			'The tone is rich and warm, fretwork is immaculate, and tuning stability is rock-solid.',
	})
	comment?: string;

	@ApiProperty({ example: true })
	isApproved!: boolean;

	@ApiPropertyOptional({ type: ReviewAuthorDto })
	author?: ReviewAuthorDto;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	updatedAt!: Date;
}
