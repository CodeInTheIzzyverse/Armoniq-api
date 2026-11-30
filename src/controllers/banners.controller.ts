import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import {
	BannerResponseDto,
	BannersQueryDto,
	CreateBannerDto,
	UpdateBannerDto,
} from '../dto/banners';
import { BannersService } from '../services/banners.service';

@ApiTags('Banners')
@Controller(API_ROUTES.BANNERS.BASE)
export class BannersController {
	constructor(private readonly bannersService: BannersService) {}

	@Get()
	@ApiOperation({
		summary: 'Get banners',
		description:
			'Retrieve paginated advertising banners. By default, returns banners based on query filters.',
	})
	@ApiResponse({
		status: 200,
		description: 'Paginated list of banners',
		type: PaginatedResponseDto<BannerResponseDto>,
	})
	async getBanners(
		@Query() query: BannersQueryDto,
	): Promise<PaginatedResponseDto<BannerResponseDto>> {
		return this.bannersService.getBanners(query);
	}

	@Get('active')
	@ApiOperation({
		summary: 'Get active banners for storefront',
		description:
			'Retrieve currently active advertising banners within valid date ranges, ordered by position.',
	})
	@ApiResponse({
		status: 200,
		description: 'Active banners for storefront display',
		type: [BannerResponseDto],
	})
	async getActiveBanners(): Promise<BannerResponseDto[]> {
		return this.bannersService.getActiveBanners();
	}

	@Get(':id')
	@ApiOperation({ summary: 'Get banner by ID' })
	@ApiParam({ name: 'id', description: 'Banner ID' })
	@ApiResponse({
		status: 200,
		description: 'Banner details',
		type: BannerResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Banner not found',
		type: ApiErrorResponse,
	})
	async getBannerById(@Param('id') id: string): Promise<BannerResponseDto> {
		return this.bannersService.getBannerById(id);
	}

	@Post()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Create a new banner (Admin only)' })
	@ApiResponse({
		status: 201,
		description: 'Banner created successfully',
		type: BannerResponseDto,
	})
	@ApiResponse({
		status: 401,
		description: 'Unauthorized',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 403,
		description: 'Forbidden - requires admin privileges',
		type: ApiErrorResponse,
	})
	async createBanner(
		@Body() dto: CreateBannerDto,
	): Promise<BannerResponseDto> {
		return this.bannersService.createBanner(dto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update banner by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Banner ID' })
	@ApiResponse({
		status: 200,
		description: 'Banner updated successfully',
		type: BannerResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Banner not found',
		type: ApiErrorResponse,
	})
	async updateBanner(
		@Param('id') id: string,
		@Body() dto: UpdateBannerDto,
	): Promise<BannerResponseDto> {
		return this.bannersService.updateBanner(id, dto);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Delete banner by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Banner ID' })
	@ApiResponse({
		status: 204,
		description: 'Banner deleted successfully',
	})
	@ApiResponse({
		status: 404,
		description: 'Banner not found',
		type: ApiErrorResponse,
	})
	async deleteBanner(@Param('id') id: string): Promise<void> {
		return this.bannersService.deleteBanner(id);
	}
}
