import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BlogPostStatus } from '../../enums';

export class BlogPostAuthorDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: 'Carlos' })
	firstName!: string;

	@ApiProperty({ example: 'Santana' })
	lastName!: string;

	@ApiProperty({ example: 'carlos@santana.com' })
	email!: string;
}

export class BlogPostResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439012' })
	authorId!: string;

	@ApiPropertyOptional({ type: BlogPostAuthorDto })
	author?: BlogPostAuthorDto;

	@ApiProperty({
		example: 'The Ultimate Guide to Choosing Your First Tube Amplifier',
	})
	title!: string;

	@ApiProperty({ example: 'ultimate-guide-choosing-first-tube-amplifier' })
	slug!: string;

	@ApiPropertyOptional({
		example:
			'Learn everything you need to know about preamp tubes, power stages, and vintage tones before buying.',
	})
	excerpt?: string;

	@ApiProperty({
		example: '# The Ultimate Guide\n\nTube amplifiers have defined...',
	})
	content!: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/blog/tube-amps.jpg',
	})
	coverImage?: string;

	@ApiProperty({ enum: BlogPostStatus, example: BlogPostStatus.PUBLISHED })
	status!: BlogPostStatus;

	@ApiProperty({ example: ['Amplifiers', 'Gear Guide', 'Tone Tips'] })
	tags!: string[];

	@ApiPropertyOptional({
		example: 'Guide to Tube Amplifiers | Armoniq Pro Audio',
	})
	metaTitle?: string;

	@ApiPropertyOptional({
		example:
			'A comprehensive walkthrough of guitar tube amplifiers, circuitry, and sound.',
	})
	metaDescription?: string;

	@ApiPropertyOptional({ example: '2026-11-30T12:00:00.000Z' })
	publishedAt?: Date;

	@ApiProperty({ example: '2026-11-30T10:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T10:00:00.000Z' })
	updatedAt!: Date;
}
