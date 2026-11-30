import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { CloudinaryService } from '../integrations/cloudinary/cloudinary.service';
import { UserRole } from '../enums/user-role.enum';
import {
	DeleteMediaResponseDto,
	MediaFolder,
	MediaMetadataDto,
	SignUploadDto,
	UploadSignatureResponseDto,
} from '../dto/media';

@Injectable()
export class MediaService {
	private readonly logger = new Logger(MediaService.name);

	constructor(private readonly cloudinaryService: CloudinaryService) {}

	isConfigured(): boolean {
		return this.cloudinaryService.isConfigured();
	}

	generateUploadSignature(
		dto: SignUploadDto,
		userRole?: UserRole,
	): UploadSignatureResponseDto {
		const targetFolder = dto.folder || MediaFolder.PRODUCTS;

		if (
			userRole === UserRole.CLIENT &&
			targetFolder !== MediaFolder.USERS
		) {
			throw new ForbiddenException(
				'Customers are only authorized to upload media to the "users" folder (e.g. profile avatars).',
			);
		}

		return this.cloudinaryService.createUploadSignature({
			folder: targetFolder,
			customPublicId: dto.customPublicId,
			transformation: dto.transformation,
			tags: dto.tags,
		});
	}

	async deleteMedia(publicId: string): Promise<DeleteMediaResponseDto> {
		const res = await this.cloudinaryService.deleteMedia(publicId);
		return {
			message:
				res.result === 'ok'
					? 'Media asset deleted successfully'
					: `Media asset deletion status: ${res.result}`,
			publicId,
			result: res.result,
		};
	}

	async deleteManyMedia(
		publicIds: string[],
	): Promise<Record<string, string>> {
		return this.cloudinaryService.deleteManyMedia(publicIds);
	}

	async getMediaDetails(publicId: string): Promise<MediaMetadataDto> {
		return this.cloudinaryService.getMediaDetails(publicId);
	}

	async cleanupProductImages(
		images: Array<{ publicId: string }>,
	): Promise<void> {
		if (!images || images.length === 0 || !this.isConfigured()) {
			return;
		}

		const publicIds = images
			.map((img) => img.publicId)
			.filter((id) => id && id.trim().length > 0);

		if (publicIds.length === 0) {
			return;
		}

		try {
			await this.cloudinaryService.deleteManyMedia(publicIds);
			this.logger.log(
				`Cleaned up ${publicIds.length} media assets from Cloudinary.`,
			);
		} catch (error) {
			this.logger.warn(
				`Failed to clean up product images from Cloudinary: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	async cleanupOrphanedProductImages(
		oldImages: Array<{ publicId: string }>,
		newImages: Array<{ publicId: string }>,
	): Promise<void> {
		if (!oldImages || oldImages.length === 0 || !this.isConfigured()) {
			return;
		}

		const newPublicIdSet = new Set(
			(newImages || []).map((img) => img.publicId),
		);

		const orphaned = oldImages
			.map((img) => img.publicId)
			.filter((id) => id && !newPublicIdSet.has(id));

		if (orphaned.length === 0) {
			return;
		}

		try {
			await this.cloudinaryService.deleteManyMedia(orphaned);
			this.logger.log(
				`Cleaned up ${orphaned.length} orphaned product images from Cloudinary.`,
			);
		} catch (error) {
			this.logger.warn(
				`Failed to clean up orphaned images: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}
}
