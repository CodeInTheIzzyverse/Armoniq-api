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
import { ProductsService } from '../services/products.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import {
	CreateProductDto,
	ProductResponseDto,
	ProductsQueryDto,
	UpdateProductDto,
} from '../dto/products';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { MessageResponseDto } from '../dto/auth';
import { API_ROUTES } from '../constants/routes';

@ApiTags('Products')
@Controller(API_ROUTES.PRODUCTS.BASE)
export class ProductsController {
	constructor(private readonly productsService: ProductsService) {}

	@Get()
	@ApiOperation({
		summary:
			'List products with search, category filtering, rating, price range, stock, sorting, and pagination',
	})
	@ApiResponse({
		status: 200,
		description: 'Products retrieved successfully',
	})
	async findAll(
		@Query() query: ProductsQueryDto,
	): Promise<PaginatedResponseDto<ProductResponseDto>> {
		return this.productsService.findAll(query);
	}

	@Get('featured')
	@ApiOperation({ summary: 'Get featured products for homepage / showcases' })
	@ApiQuery({
		name: 'limit',
		required: false,
		type: Number,
		example: 8,
		description: 'Number of featured products to return',
	})
	@ApiResponse({
		status: 200,
		description: 'Featured products retrieved successfully',
		type: [ProductResponseDto],
	})
	async findFeatured(
		@Query('limit') limit?: number,
	): Promise<ProductResponseDto[]> {
		return this.productsService.findFeatured(limit ? Number(limit) : 8);
	}

	@Get('slug/:slug')
	@ApiOperation({ summary: 'Get product by slug' })
	@ApiResponse({
		status: 200,
		description: 'Product retrieved successfully',
		type: ProductResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async findBySlug(@Param('slug') slug: string): Promise<ProductResponseDto> {
		return this.productsService.findBySlug(slug);
	}

	@Get(':id')
	@ApiOperation({ summary: 'Get product by ID' })
	@ApiResponse({
		status: 200,
		description: 'Product retrieved successfully',
		type: ProductResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async findById(@Param('id') id: string): Promise<ProductResponseDto> {
		return this.productsService.findById(id);
	}

	@Post()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create a new product (Admin only)' })
	@ApiResponse({
		status: 201,
		description: 'Product created successfully',
		type: ProductResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Validation error or invalid category/subcategory',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 409,
		description: 'Product name or slug already exists',
		type: ApiErrorResponse,
	})
	async create(
		@Body() createProductDto: CreateProductDto,
	): Promise<ProductResponseDto> {
		return this.productsService.create(createProductDto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update product (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Product updated successfully',
		type: ProductResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async update(
		@Param('id') id: string,
		@Body() updateProductDto: UpdateProductDto,
	): Promise<ProductResponseDto> {
		return this.productsService.update(id, updateProductDto);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Delete product (Admin only)' })
	@ApiQuery({
		name: 'hard',
		required: false,
		type: Boolean,
		description: 'Permanently delete product instead of soft-delete',
	})
	@ApiResponse({
		status: 200,
		description: 'Product deleted successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async delete(
		@Param('id') id: string,
		@Query('hard') hard?: string,
	): Promise<MessageResponseDto> {
		const isHard = hard === 'true';
		return this.productsService.delete(id, isHard);
	}

	@Patch(':id/featured')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Mark/unmark product as featured (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Featured status updated successfully',
		type: ProductResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async setFeatured(
		@Param('id') id: string,
		@Body('isFeatured') isFeatured: boolean,
	): Promise<ProductResponseDto> {
		return this.productsService.setFeatured(id, Boolean(isFeatured));
	}
}
