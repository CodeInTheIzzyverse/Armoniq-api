import {
	Injectable,
	Logger,
	OnModuleInit,
	ServiceUnavailableException,
	NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	v2 as cloudinary,
	UploadApiOptions,
	UploadApiResponse,
} from 'cloudinary';
import { CloudinaryConfig } from '../../config/cloudinary.config';
import {
	getCloudinaryFolder,
	MediaFolder,
	MediaMetadataDto,
	UploadSignatureResponseDto,
} from '../../dto/media';

export interface CreateSignatureOptions {
	folder?: MediaFolder | string;
	customPublicId?: string;
	transformation?: string;
	tags?: string;
}

@Injectable()
export class CloudinaryService implements OnModuleInit {
	private readonly logger = new Logger(CloudinaryService.name);
	private cloudName: string = '';
	private apiKey: string = '';
	private apiSecret: string = '';

	constructor(private readonly configService: ConfigService) {}

	onModuleInit() {
		this.initialize();
	}

	private initialize(): void {
		const config = this.configService.get<CloudinaryConfig>(
			'cloudinary',
		) || {
			cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
			apiKey: process.env.CLOUDINARY_API_KEY || '',
			apiSecret: process.env.CLOUDINARY_API_SECRET || '',
		};

		this.cloudName = config.cloudName;
		this.apiKey = config.apiKey;
		this.apiSecret = config.apiSecret;

		if (this.isConfigured()) {
			cloudinary.config({
				cloud_name: this.cloudName,
				api_key: this.apiKey,
				api_secret: this.apiSecret,
				secure: true,
			});
			this.logger.log('Cloudinary integration initialized successfully.');
		} else {
			this.logger.warn(
				'Cloudinary credentials are not fully configured. Media uploads and management will be unavailable until credentials are set in .env.',
			);
		}
	}

	isConfigured(): boolean {
		return Boolean(
			this.cloudName &&
			this.apiKey &&
			this.apiSecret &&
			this.cloudName.trim().length > 0 &&
			this.apiKey.trim().length > 0 &&
			this.apiSecret.trim().length > 0,
		);
	}

	getCloudName(): string {
		return this.cloudName;
	}

	getApiKey(): string {
		return this.apiKey;
	}

	private checkConfiguration(): void {
		if (!this.isConfigured()) {
			throw new ServiceUnavailableException(
				'Cloudinary credentials are not configured. Please define CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your .env file.',
			);
		}
	}

	createUploadSignature(
		options: CreateSignatureOptions = {},
	): UploadSignatureResponseDto {
		this.checkConfiguration();

		const timestamp = Math.floor(Date.now() / 1000);
		const folder = getCloudinaryFolder(
			options.folder || MediaFolder.PRODUCTS,
		);

		const paramsToSign: Record<string, string | number> = {
			folder,
			timestamp,
		};

		if (
			options.customPublicId &&
			options.customPublicId.trim().length > 0
		) {
			paramsToSign.public_id = options.customPublicId.trim();
		}

		if (
			options.transformation &&
			options.transformation.trim().length > 0
		) {
			paramsToSign.transformation = options.transformation.trim();
		}

		if (options.tags && options.tags.trim().length > 0) {
			paramsToSign.tags = options.tags.trim();
		}

		const signature = cloudinary.utils.api_sign_request(
			paramsToSign,
			this.apiSecret,
		);

		const uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;

		return {
			signature,
			timestamp,
			apiKey: this.apiKey,
			cloudName: this.cloudName,
			folder,
			uploadUrl,
			publicId: options.customPublicId?.trim(),
			transformation: options.transformation?.trim(),
			tags: options.tags?.trim(),
		};
	}

	async deleteMedia(publicId: string): Promise<{ result: string }> {
		this.checkConfiguration();

		if (!publicId || publicId.trim().length === 0) {
			return { result: 'not found' };
		}

		try {
			const res = (await cloudinary.uploader.destroy(publicId.trim(), {
				invalidate: true,
			})) as { result?: string };
			return { result: res.result || 'ok' };
		} catch (error) {
			this.logger.error(
				`Failed to delete media with publicId "${publicId}": ${error instanceof Error ? error.message : String(error)}`,
			);
			throw error;
		}
	}

	async deleteManyMedia(
		publicIds: string[],
	): Promise<Record<string, string>> {
		this.checkConfiguration();

		const validIds = publicIds
			.map((id) => id?.trim())
			.filter((id): id is string => Boolean(id && id.length > 0));

		if (validIds.length === 0) {
			return {};
		}

		try {
			const res = (await cloudinary.api.delete_resources(validIds, {
				invalidate: true,
			})) as { deleted?: Record<string, string> };
			return res.deleted || {};
		} catch (error) {
			this.logger.error(
				`Failed to batch delete media: ${error instanceof Error ? error.message : String(error)}`,
			);
			throw error;
		}
	}

	async getMediaDetails(publicId: string): Promise<MediaMetadataDto> {
		this.checkConfiguration();

		if (!publicId || publicId.trim().length === 0) {
			throw new NotFoundException('Public ID is required');
		}

		try {
			const resource = (await cloudinary.api.resource(
				publicId.trim(),
			)) as {
				public_id: string;
				url: string;
				secure_url?: string;
				format?: string;
				width?: number;
				height?: number;
				bytes?: number;
				resource_type?: string;
				created_at?: string;
			};

			return {
				publicId: resource.public_id,
				url: resource.url,
				secureUrl: resource.secure_url,
				format: resource.format,
				width: resource.width,
				height: resource.height,
				bytes: resource.bytes,
				resourceType: resource.resource_type,
				createdAt: resource.created_at,
			};
		} catch (error: unknown) {
			const err = error as {
				http_code?: number;
				message?: string;
				error?: { http_code?: number };
			};
			if (err?.http_code === 404 || err?.error?.http_code === 404) {
				throw new NotFoundException(
					`Media asset with publicId "${publicId}" not found in Cloudinary`,
				);
			}
			const message = err?.message || String(error);
			this.logger.error(
				`Failed to retrieve media details for "${publicId}": ${message}`,
			);
			throw error;
		}
	}

	async uploadFile(
		file: string,
		options: UploadApiOptions = {},
	): Promise<UploadApiResponse> {
		this.checkConfiguration();

		const folder = getCloudinaryFolder(
			options.folder || MediaFolder.PRODUCTS,
		);

		return cloudinary.uploader.upload(file, {
			...options,
			folder,
		});
	}

	async uploadStream(
		buffer: Buffer,
		options: UploadApiOptions = {},
	): Promise<UploadApiResponse> {
		this.checkConfiguration();

		const folder = getCloudinaryFolder(
			options.folder || MediaFolder.PRODUCTS,
		);

		return new Promise((resolve, reject) => {
			const uploadStream = cloudinary.uploader.upload_stream(
				{
					...options,
					folder,
				},
				(error, result) => {
					if (error || !result) {
						return reject(
							error instanceof Error
								? error
								: new Error('Upload stream failed'),
						);
					}
					resolve(result);
				},
			);

			uploadStream.end(buffer);
		});
	}
}
