import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsEmail,
	IsObject,
	IsOptional,
	IsString,
	ValidateNested,
} from 'class-validator';

export class StoreContactDto {
	@ApiPropertyOptional({ example: 'support@armoniq.com' })
	@IsEmail({}, { message: 'Invalid contact email' })
	@IsOptional()
	email?: string;

	@ApiPropertyOptional({ example: '+57 300 123 4567' })
	@IsString()
	@IsOptional()
	phone?: string;

	@ApiPropertyOptional({ example: 'Calle 100 #15-20, Bogotá, Colombia' })
	@IsString()
	@IsOptional()
	address?: string;
}

export class StoreSocialLinksDto {
	@ApiPropertyOptional({ example: 'https://facebook.com/armoniq' })
	@IsString()
	@IsOptional()
	facebook?: string;

	@ApiPropertyOptional({ example: 'https://instagram.com/armoniq' })
	@IsString()
	@IsOptional()
	instagram?: string;

	@ApiPropertyOptional({ example: 'https://twitter.com/armoniq' })
	@IsString()
	@IsOptional()
	twitter?: string;

	@ApiPropertyOptional({ example: 'https://youtube.com/@armoniq' })
	@IsString()
	@IsOptional()
	youtube?: string;

	@ApiPropertyOptional({ example: 'https://tiktok.com/@armoniq' })
	@IsString()
	@IsOptional()
	tiktok?: string;
}

export class UpdateStoreSettingsDto {
	@ApiPropertyOptional({ example: 'Armoniq' })
	@IsString()
	@IsOptional()
	storeName?: string;

	@ApiPropertyOptional({
		example: 'Premium Musical Instruments & Pro Audio Gear',
	})
	@IsString()
	@IsOptional()
	slogan?: string;

	@ApiPropertyOptional({
		example:
			'Armoniq is Colombia premier boutique music store, offering certified world-class brands.',
	})
	@IsString()
	@IsOptional()
	description?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/favicon.ico',
	})
	@IsString()
	@IsOptional()
	favicon?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/logo-header.png',
	})
	@IsString()
	@IsOptional()
	headerLogo?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/logo-footer.png',
	})
	@IsString()
	@IsOptional()
	footerLogo?: string;

	@ApiPropertyOptional({
		example:
			'https://res.cloudinary.com/armoniq/image/upload/v1/branding/isotipo.png',
	})
	@IsString()
	@IsOptional()
	isotipo?: string;

	@ApiPropertyOptional({ type: StoreContactDto })
	@IsObject()
	@ValidateNested()
	@Type(() => StoreContactDto)
	@IsOptional()
	contact?: StoreContactDto;

	@ApiPropertyOptional({ type: StoreSocialLinksDto })
	@IsObject()
	@ValidateNested()
	@Type(() => StoreSocialLinksDto)
	@IsOptional()
	socialLinks?: StoreSocialLinksDto;

	@ApiPropertyOptional({ example: 'COP' })
	@IsString()
	@IsOptional()
	currency?: string;
}
