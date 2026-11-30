import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsArray,
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
} from 'class-validator';
import { BlogPostStatus } from '../../enums';

export class CreateBlogPostDto {
	@ApiProperty({
		description: 'Post title',
		example: 'The Ultimate Guide to Choosing Your First Tube Amplifier',
	})
	@IsString()
	@IsNotEmpty({ message: 'Title is required' })
	title!: string;

	@ApiPropertyOptional({
		description: 'Custom slug (auto-generated from title if omitted)',
		example: 'ultimate-guide-choosing-first-tube-amplifier',
	})
	@IsString()
	@IsOptional()
	slug?: string;

	@ApiProperty({
		description: 'Full blog post content (Markdown or HTML)',
		example:
			'# The Ultimate Guide\n\nTube amplifiers have defined the sound of rock, blues, and jazz for decades...',
	})
	@IsString()
	@IsNotEmpty({ message: 'Content is required' })
	content!: string;

	@ApiPropertyOptional({
		description: 'Short summary or teaser excerpt',
		example:
			'Learn everything you need to know about preamp tubes, power stages, and vintage tones before buying.',
	})
	@IsString()
	@IsOptional()
	excerpt?: string;

	@ApiPropertyOptional({
		description: 'Cover image URL',
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/blog/tube-amps.jpg',
	})
	@IsString()
	@IsOptional()
	coverImage?: string;

	@ApiPropertyOptional({
		description: 'Publishing status (DRAFT, PUBLISHED, ARCHIVED)',
		enum: BlogPostStatus,
		default: BlogPostStatus.DRAFT,
	})
	@IsEnum(BlogPostStatus)
	@IsOptional()
	status?: BlogPostStatus;

	@ApiPropertyOptional({
		description: 'Tags / Categories associated with the post',
		example: ['Amplifiers', 'Gear Guide', 'Tone Tips'],
	})
	@IsArray()
	@IsString({ each: true })
	@IsOptional()
	tags?: string[];

	@ApiPropertyOptional({
		description: 'WordPress-style SEO meta title',
		example: 'Guide to Tube Amplifiers | Armoniq Pro Audio',
	})
	@IsString()
	@IsOptional()
	metaTitle?: string;

	@ApiPropertyOptional({
		description: 'WordPress-style SEO meta description',
		example:
			'A comprehensive walkthrough of guitar tube amplifiers, circuitry, maintenance, and sound characteristics.',
	})
	@IsString()
	@IsOptional()
	metaDescription?: string;
}
