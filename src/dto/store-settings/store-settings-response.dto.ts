import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	StoreContactDto,
	StoreSocialLinksDto,
} from './update-store-settings.dto';

export class StoreSettingsResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: 'Armoniq' })
	storeName!: string;

	@ApiPropertyOptional({
		example: 'Premium Musical Instruments & Pro Audio Gear',
	})
	slogan?: string;

	@ApiPropertyOptional({
		example:
			'Armoniq is Colombia premier boutique music store, offering certified world-class brands.',
	})
	description?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/favicon.ico',
	})
	favicon?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/logo-header.png',
	})
	headerLogo?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/logo-footer.png',
	})
	footerLogo?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/isotipo.png',
	})
	isotipo?: string;

	@ApiProperty({ type: StoreContactDto })
	contact!: StoreContactDto;

	@ApiProperty({ type: StoreSocialLinksDto })
	socialLinks!: StoreSocialLinksDto;

	@ApiProperty({ example: 'COP' })
	currency!: string;

	@ApiProperty({ example: '2026-11-30T10:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-11-30T10:00:00.000Z' })
	updatedAt!: Date;
}
