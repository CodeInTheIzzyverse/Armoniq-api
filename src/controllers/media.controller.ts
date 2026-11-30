import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { MediaService } from '../services/media.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { CurrentUser } from '../decorators/current-user.decorator';
import { UserRole } from '../enums/user-role.enum';
import {
	DeleteMediaDto,
	DeleteMediaResponseDto,
	MediaMetadataDto,
	SignUploadDto,
	UploadSignatureResponseDto,
} from '../dto/media';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { API_ROUTES } from '../constants/routes';

@ApiTags('Media')
@Controller(API_ROUTES.MEDIA.BASE)
export class MediaController {
	constructor(private readonly mediaService: MediaService) {}

	@Post(API_ROUTES.MEDIA.SIGNATURE)
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary:
			'Generate secure signed upload parameters for Cloudinary direct uploads',
		description:
			'Enables storefront/admin clients to upload media directly to Cloudinary without exposing sensitive credentials. Admins can upload to all folders; customers can only upload to the users folder (e.g., profile avatars).',
	})
	@ApiResponse({
		status: 200,
		description: 'Signed upload parameters generated successfully',
		type: UploadSignatureResponseDto,
	})
	@ApiResponse({
		status: 401,
		description: 'Unauthorized',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 403,
		description: 'Forbidden: Insufficient permissions for target folder',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 503,
		description:
			'Service Unavailable: Cloudinary credentials not configured',
		type: ApiErrorResponse,
	})
	generateSignature(
		@Body() signUploadDto: SignUploadDto,
		@CurrentUser() user: { id: string; role: UserRole },
	): UploadSignatureResponseDto {
		return this.mediaService.generateUploadSignature(
			signUploadDto,
			user?.role,
		);
	}

	@Get(API_ROUTES.MEDIA.DETAILS)
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Retrieve Cloudinary asset metadata by public ID (Admin only)',
	})
	@ApiQuery({
		name: 'publicId',
		required: true,
		type: String,
		description:
			'Cloudinary public identifier (e.g., armoniq/products/fender-strat)',
		example: 'armoniq/products/fender-strat',
	})
	@ApiResponse({
		status: 200,
		description: 'Asset metadata retrieved successfully',
		type: MediaMetadataDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Media asset not found in Cloudinary',
		type: ApiErrorResponse,
	})
	async getMediaDetails(
		@Query('publicId') publicId: string,
	): Promise<MediaMetadataDto> {
		if (!publicId || publicId.trim().length === 0) {
			throw new BadRequestException(
				'Query parameter "publicId" is required',
			);
		}
		return this.mediaService.getMediaDetails(publicId.trim());
	}

	@Delete()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary:
			'Delete a media asset from Cloudinary by public ID (Admin only)',
		description:
			'Accepts the public ID via query parameter (?publicId=...) or request body ({ "publicId": "..." }).',
	})
	@ApiQuery({
		name: 'publicId',
		required: false,
		type: String,
		description: 'Cloudinary public identifier to delete',
	})
	@ApiResponse({
		status: 200,
		description: 'Media asset deleted successfully',
		type: DeleteMediaResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'publicId is required',
		type: ApiErrorResponse,
	})
	async deleteMedia(
		@Query('publicId') queryPublicId?: string,
		@Body() bodyDto?: DeleteMediaDto,
	): Promise<DeleteMediaResponseDto> {
		const targetPublicId =
			queryPublicId?.trim() || bodyDto?.publicId?.trim();
		if (!targetPublicId) {
			throw new BadRequestException(
				'Media publicId is required via query parameter (?publicId=...) or request body.',
			);
		}
		return this.mediaService.deleteMedia(targetPublicId);
	}
}
