import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from '../../../src/controllers/products.controller';
import { ProductsService } from '../../../src/services/products.service';
import { ProductResponseDto } from '../../../src/dto/products';
import { PaginatedResponseDto } from '../../../src/dto/paginated-response.dto';

describe('ProductsController', () => {
	let controller: ProductsController;

	const mockProductDto: ProductResponseDto = {
		id: '507f1f77bcf86cd799439099',
		name: 'Fender Stratocaster',
		slug: 'fender-stratocaster',
		description: 'Iconic electric guitar',
		price: 1199.99,
		stock: 15,
		images: [],
		categoryId: '507f1f77bcf86cd799439011',
		subcategoryId: '507f1f77bcf86cd799439022',
		specifications: { color: 'Sunburst' },
		rating: 4.8,
		reviewCount: 20,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockPaginatedProducts: PaginatedResponseDto<ProductResponseDto> = {
		data: [mockProductDto],
		meta: {
			total: 1,
			page: 1,
			limit: 10,
			pages: 1,
			hasNextPage: false,
			hasPreviousPage: false,
		},
	};

	const mockProductsService = {
		findAll: vi.fn(),
		findFeatured: vi.fn(),
		findBySlug: vi.fn(),
		findById: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		setFeatured: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			controllers: [ProductsController],
			providers: [
				{
					provide: ProductsService,
					useValue: mockProductsService,
				},
			],
		}).compile();

		controller = module.get<ProductsController>(ProductsController);
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	describe('findAll', () => {
		it('should forward query to service.findAll', async () => {
			mockProductsService.findAll.mockResolvedValue(
				mockPaginatedProducts,
			);

			const query = { page: 1, limit: 10, search: 'Stratocaster' };
			const result = await controller.findAll(query);

			expect(mockProductsService.findAll).toHaveBeenCalledWith(query);
			expect(result).toEqual(mockPaginatedProducts);
		});
	});

	describe('findFeatured', () => {
		it('should call findFeatured with default limit of 8 when limit not provided', async () => {
			mockProductsService.findFeatured.mockResolvedValue([
				mockProductDto,
			]);

			const result = await controller.findFeatured(undefined);

			expect(mockProductsService.findFeatured).toHaveBeenCalledWith(8);
			expect(result).toEqual([mockProductDto]);
		});

		it('should call findFeatured with specified limit', async () => {
			mockProductsService.findFeatured.mockResolvedValue([
				mockProductDto,
			]);

			const result = await controller.findFeatured(4);

			expect(mockProductsService.findFeatured).toHaveBeenCalledWith(4);
			expect(result).toEqual([mockProductDto]);
		});
	});

	describe('findBySlug', () => {
		it('should find product by slug', async () => {
			mockProductsService.findBySlug.mockResolvedValue(mockProductDto);

			const result = await controller.findBySlug('fender-stratocaster');

			expect(mockProductsService.findBySlug).toHaveBeenCalledWith(
				'fender-stratocaster',
			);
			expect(result).toEqual(mockProductDto);
		});
	});

	describe('findById', () => {
		it('should find product by id', async () => {
			mockProductsService.findById.mockResolvedValue(mockProductDto);

			const result = await controller.findById(mockProductDto.id);

			expect(mockProductsService.findById).toHaveBeenCalledWith(
				mockProductDto.id,
			);
			expect(result).toEqual(mockProductDto);
		});
	});

	describe('create', () => {
		it('should create product', async () => {
			const createDto = {
				name: 'Fender Stratocaster',
				description: 'Iconic electric guitar',
				price: 1199.99,
				stock: 15,
				categoryId: mockProductDto.categoryId,
			};
			mockProductsService.create.mockResolvedValue(mockProductDto);

			const result = await controller.create(createDto);

			expect(mockProductsService.create).toHaveBeenCalledWith(createDto);
			expect(result).toEqual(mockProductDto);
		});
	});

	describe('update', () => {
		it('should update product', async () => {
			const updateDto = { price: 1299.99 };
			mockProductsService.update.mockResolvedValue({
				...mockProductDto,
				price: 1299.99,
			});

			const result = await controller.update(
				mockProductDto.id,
				updateDto,
			);

			expect(mockProductsService.update).toHaveBeenCalledWith(
				mockProductDto.id,
				updateDto,
			);
			expect(result.price).toBe(1299.99);
		});
	});

	describe('delete', () => {
		it('should delete product with soft delete by default', async () => {
			const response = { message: 'Product deleted successfully' };
			mockProductsService.delete.mockResolvedValue(response);

			const result = await controller.delete(
				mockProductDto.id,
				undefined,
			);

			expect(mockProductsService.delete).toHaveBeenCalledWith(
				mockProductDto.id,
				false,
			);
			expect(result).toEqual(response);
		});

		it('should delete product permanently when hard is true', async () => {
			const response = { message: 'Product deleted successfully' };
			mockProductsService.delete.mockResolvedValue(response);

			const result = await controller.delete(mockProductDto.id, 'true');

			expect(mockProductsService.delete).toHaveBeenCalledWith(
				mockProductDto.id,
				true,
			);
			expect(result).toEqual(response);
		});
	});

	describe('setFeatured', () => {
		it('should update featured status', async () => {
			mockProductsService.setFeatured.mockResolvedValue({
				...mockProductDto,
				isFeatured: true,
			});

			const result = await controller.setFeatured(
				mockProductDto.id,
				true,
			);

			expect(mockProductsService.setFeatured).toHaveBeenCalledWith(
				mockProductDto.id,
				true,
			);
			expect(result.isFeatured).toBe(true);
		});
	});
});
