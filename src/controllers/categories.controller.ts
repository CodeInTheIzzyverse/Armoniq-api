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
	ApiQuery,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { CategoriesService } from '../services/categories.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import {
	CategoryResponseDto,
	CreateCategoryDto,
	CreateSubcategoryDto,
	SubcategoryResponseDto,
	UpdateCategoryDto,
	UpdateSubcategoryDto,
} from '../dto/categories';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { MessageResponseDto } from '../dto/auth';
import { API_ROUTES } from '../constants/routes';

@ApiTags('Categories')
@Controller(API_ROUTES.CATEGORIES.BASE)
export class CategoriesController {
	constructor(private readonly categoriesService: CategoriesService) {}

	// --- Categories Endpoints ---

	@Get()
	@ApiOperation({ summary: 'Get all categories' })
	@ApiQuery({
		name: 'activeOnly',
		required: false,
		type: Boolean,
		description: 'Filter active categories only',
	})
	@ApiResponse({
		status: 200,
		description: 'Categories retrieved successfully',
		type: [CategoryResponseDto],
	})
	async findAll(
		@Query('activeOnly') activeOnly?: string,
	): Promise<CategoryResponseDto[]> {
		const isTrue = activeOnly === 'true' || activeOnly === undefined;
		return this.categoriesService.findAll(isTrue);
	}

	@Get('subcategories/all')
	@ApiOperation({ summary: 'Get all subcategories across all categories' })
	@ApiResponse({
		status: 200,
		description: 'Subcategories retrieved successfully',
		type: [SubcategoryResponseDto],
	})
	async findAllSubcategories(): Promise<SubcategoryResponseDto[]> {
		return this.categoriesService.findAllSubcategories(true);
	}

	@Get('slug/:slug')
	@ApiOperation({ summary: 'Get category by slug' })
	@ApiResponse({
		status: 200,
		description: 'Category retrieved successfully',
		type: CategoryResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Category not found',
		type: ApiErrorResponse,
	})
	async findBySlug(
		@Param('slug') slug: string,
	): Promise<CategoryResponseDto> {
		return this.categoriesService.findBySlug(slug);
	}

	@Get(':id')
	@ApiOperation({ summary: 'Get category by ID' })
	@ApiResponse({
		status: 200,
		description: 'Category retrieved successfully',
		type: CategoryResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Category not found',
		type: ApiErrorResponse,
	})
	async findById(@Param('id') id: string): Promise<CategoryResponseDto> {
		return this.categoriesService.findById(id);
	}

	@Get(':id/subcategories')
	@ApiOperation({ summary: 'Get subcategories for a category' })
	@ApiResponse({
		status: 200,
		description: 'Subcategories retrieved successfully',
		type: [SubcategoryResponseDto],
	})
	@ApiResponse({
		status: 404,
		description: 'Category not found',
		type: ApiErrorResponse,
	})
	async findSubcategoriesByCategoryId(
		@Param('id') id: string,
	): Promise<SubcategoryResponseDto[]> {
		return this.categoriesService.findSubcategoriesByCategoryId(id, true);
	}

	@Post()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create category (Admin only)' })
	@ApiResponse({
		status: 201,
		description: 'Category created successfully',
		type: CategoryResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Validation error',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 409,
		description: 'Category name or slug already exists',
		type: ApiErrorResponse,
	})
	async create(
		@Body() createCategoryDto: CreateCategoryDto,
	): Promise<CategoryResponseDto> {
		return this.categoriesService.create(createCategoryDto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update category (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Category updated successfully',
		type: CategoryResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Category not found',
		type: ApiErrorResponse,
	})
	async update(
		@Param('id') id: string,
		@Body() updateCategoryDto: UpdateCategoryDto,
	): Promise<CategoryResponseDto> {
		return this.categoriesService.update(id, updateCategoryDto);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Delete category (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Category deleted successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Cannot delete category with subcategories or products',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Category not found',
		type: ApiErrorResponse,
	})
	async delete(@Param('id') id: string): Promise<MessageResponseDto> {
		return this.categoriesService.delete(id);
	}

	// --- Subcategories Management ---

	@Post('subcategories')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create subcategory (Admin only)' })
	@ApiResponse({
		status: 201,
		description: 'Subcategory created successfully',
		type: SubcategoryResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Validation error or parent category not found',
		type: ApiErrorResponse,
	})
	async createSubcategory(
		@Body() createSubcategoryDto: CreateSubcategoryDto,
	): Promise<SubcategoryResponseDto> {
		return this.categoriesService.createSubcategory(createSubcategoryDto);
	}

	@Get('subcategories/:id')
	@ApiOperation({ summary: 'Get subcategory by ID' })
	@ApiResponse({
		status: 200,
		description: 'Subcategory retrieved successfully',
		type: SubcategoryResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Subcategory not found',
		type: ApiErrorResponse,
	})
	async findSubcategoryById(
		@Param('id') id: string,
	): Promise<SubcategoryResponseDto> {
		return this.categoriesService.findSubcategoryById(id);
	}

	@Patch('subcategories/:id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update subcategory (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Subcategory updated successfully',
		type: SubcategoryResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Subcategory not found',
		type: ApiErrorResponse,
	})
	async updateSubcategory(
		@Param('id') id: string,
		@Body() updateSubcategoryDto: UpdateSubcategoryDto,
	): Promise<SubcategoryResponseDto> {
		return this.categoriesService.updateSubcategory(
			id,
			updateSubcategoryDto,
		);
	}

	@Delete('subcategories/:id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Delete subcategory (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Subcategory deleted successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Cannot delete subcategory with associated products',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Subcategory not found',
		type: ApiErrorResponse,
	})
	async deleteSubcategory(
		@Param('id') id: string,
	): Promise<MessageResponseDto> {
		return this.categoriesService.deleteSubcategory(id);
	}
}
