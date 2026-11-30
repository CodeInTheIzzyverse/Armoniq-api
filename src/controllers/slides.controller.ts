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
	CreateSlideDto,
	SlideResponseDto,
	SlidesQueryDto,
	UpdateSlideDto,
} from '../dto/slides';
import { SlidesService } from '../services/slides.service';

@ApiTags('Slides')
@Controller(API_ROUTES.SLIDES.BASE)
export class SlidesController {
	constructor(private readonly slidesService: SlidesService) {}

	@Get()
	@ApiOperation({
		summary: 'Get homepage slides',
		description:
			'Retrieve paginated slides. By default, returns slides according to query filters.',
	})
	@ApiResponse({
		status: 200,
		description: 'Paginated list of slides',
		type: PaginatedResponseDto<SlideResponseDto>,
	})
	async getSlides(
		@Query() query: SlidesQueryDto,
	): Promise<PaginatedResponseDto<SlideResponseDto>> {
		return this.slidesService.getSlides(query);
	}

	@Get('active')
	@ApiOperation({
		summary: 'Get active slides for homepage carousel',
		description:
			'Retrieve active hero carousel slides sorted by display order for the storefront homepage.',
	})
	@ApiResponse({
		status: 200,
		description: 'Active slides sorted by display order',
		type: [SlideResponseDto],
	})
	async getActiveSlides(): Promise<SlideResponseDto[]> {
		return this.slidesService.getActiveSlides();
	}

	@Get(':id')
	@ApiOperation({ summary: 'Get slide by ID' })
	@ApiParam({ name: 'id', description: 'Slide ID' })
	@ApiResponse({
		status: 200,
		description: 'Slide details',
		type: SlideResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Slide not found',
		type: ApiErrorResponse,
	})
	async getSlideById(@Param('id') id: string): Promise<SlideResponseDto> {
		return this.slidesService.getSlideById(id);
	}

	@Post()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Create a new slide (Admin only)' })
	@ApiResponse({
		status: 201,
		description: 'Slide created successfully',
		type: SlideResponseDto,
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
	async createSlide(@Body() dto: CreateSlideDto): Promise<SlideResponseDto> {
		return this.slidesService.createSlide(dto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update slide by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Slide ID' })
	@ApiResponse({
		status: 200,
		description: 'Slide updated successfully',
		type: SlideResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Slide not found',
		type: ApiErrorResponse,
	})
	async updateSlide(
		@Param('id') id: string,
		@Body() dto: UpdateSlideDto,
	): Promise<SlideResponseDto> {
		return this.slidesService.updateSlide(id, dto);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Delete slide by ID (Admin only)' })
	@ApiParam({ name: 'id', description: 'Slide ID' })
	@ApiResponse({
		status: 204,
		description: 'Slide deleted successfully',
	})
	@ApiResponse({
		status: 404,
		description: 'Slide not found',
		type: ApiErrorResponse,
	})
	async deleteSlide(@Param('id') id: string): Promise<void> {
		return this.slidesService.deleteSlide(id);
	}
}
