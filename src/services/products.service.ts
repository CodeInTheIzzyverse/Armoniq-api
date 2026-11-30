import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	Optional,
} from '@nestjs/common';
import { ProductRepository } from '../repositories/product.repository';
import { CategoryRepository } from '../repositories/category.repository';
import { SubcategoryRepository } from '../repositories/subcategory.repository';
import { MediaService } from './media.service';
import {
	CreateProductDto,
	ProductResponseDto,
	ProductsQueryDto,
	UpdateProductDto,
} from '../dto/products';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ProductModel } from '../models/product.model';
import { getPaginationOptions } from '../utils/pagination';
import { slugify } from '../utils/slug';

@Injectable()
export class ProductsService {
	constructor(
		private readonly productRepository: ProductRepository,
		private readonly categoryRepository: CategoryRepository,
		private readonly subcategoryRepository: SubcategoryRepository,
		@Optional()
		private readonly mediaService?: MediaService,
	) {}

	async create(dto: CreateProductDto): Promise<ProductResponseDto> {
		const categoryExists = await this.categoryRepository.existsById(
			dto.categoryId,
		);
		if (!categoryExists) {
			throw new BadRequestException(
				`Category with ID "${dto.categoryId}" not found`,
			);
		}

		if (dto.subcategoryId) {
			const subcat = await this.subcategoryRepository.findById(
				dto.subcategoryId,
			);
			if (!subcat) {
				throw new BadRequestException(
					`Subcategory with ID "${dto.subcategoryId}" not found`,
				);
			}
			if (subcat.categoryId !== dto.categoryId) {
				throw new BadRequestException(
					`Subcategory "${subcat.name}" does not belong to the specified category`,
				);
			}
		}

		const slug = slugify(dto.name);
		const slugExists = await this.productRepository.existsBySlug(slug);
		if (slugExists) {
			throw new ConflictException(
				`Product with name/slug "${slug}" already exists`,
			);
		}

		const product = await this.productRepository.create({
			name: dto.name,
			slug,
			description: dto.description,
			price: dto.price,
			stock: dto.stock,
			images: dto.images || [],
			categoryId: dto.categoryId,
			subcategoryId: dto.subcategoryId,
			specifications: dto.specifications,
			isFeatured: dto.isFeatured ?? false,
			isActive: dto.isActive ?? true,
		});

		return this.mapToResponseDto(product);
	}

	async findById(id: string): Promise<ProductResponseDto> {
		const product = await this.productRepository.findById(id);
		if (!product) {
			throw new NotFoundException('Product not found');
		}
		return this.mapToResponseDto(product);
	}

	async findBySlug(slug: string): Promise<ProductResponseDto> {
		const product = await this.productRepository.findBySlug(slug);
		if (!product) {
			throw new NotFoundException('Product not found');
		}
		return this.mapToResponseDto(product);
	}

	async update(
		id: string,
		dto: UpdateProductDto,
	): Promise<ProductResponseDto> {
		const existing = await this.productRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Product not found');
		}

		const targetCategoryId = dto.categoryId || existing.categoryId;
		if (dto.categoryId && dto.categoryId !== existing.categoryId) {
			const categoryExists = await this.categoryRepository.existsById(
				dto.categoryId,
			);
			if (!categoryExists) {
				throw new BadRequestException(
					`Category with ID "${dto.categoryId}" not found`,
				);
			}
		}

		if (dto.subcategoryId) {
			const subcat = await this.subcategoryRepository.findById(
				dto.subcategoryId,
			);
			if (!subcat) {
				throw new BadRequestException(
					`Subcategory with ID "${dto.subcategoryId}" not found`,
				);
			}
			if (subcat.categoryId !== targetCategoryId) {
				throw new BadRequestException(
					`Subcategory "${subcat.name}" does not belong to category "${targetCategoryId}"`,
				);
			}
		}

		let slug = existing.slug;
		if (dto.name && dto.name !== existing.name) {
			slug = slugify(dto.name);
			const slugExists = await this.productRepository.existsBySlug(
				slug,
				id,
			);
			if (slugExists) {
				throw new ConflictException(
					`Product with name/slug "${slug}" already exists`,
				);
			}
		}

		if (dto.images && this.mediaService && existing.images?.length > 0) {
			await this.mediaService.cleanupOrphanedProductImages(
				existing.images,
				dto.images,
			);
		}

		const updated = await this.productRepository.update(id, {
			...dto,
			slug,
		});

		if (!updated) {
			throw new NotFoundException('Product not found');
		}

		return this.mapToResponseDto(updated);
	}

	async delete(
		id: string,
		hardDelete: boolean = false,
	): Promise<{ message: string }> {
		const existing = await this.productRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Product not found');
		}

		if (hardDelete) {
			await this.productRepository.delete(id);
			if (this.mediaService && existing.images?.length > 0) {
				await this.mediaService.cleanupProductImages(existing.images);
			}
		} else {
			await this.productRepository.softDelete(id);
		}

		return { message: 'Product deleted successfully' };
	}

	async findAll(
		query: ProductsQueryDto,
	): Promise<PaginatedResponseDto<ProductResponseDto>> {
		const { skip, limit, page } = getPaginationOptions(
			query.page,
			query.limit,
		);

		const { products, total } = await this.productRepository.findAll(
			{
				categoryId: query.categoryId,
				subcategoryId: query.subcategoryId,
				minPrice: query.minPrice,
				maxPrice: query.maxPrice,
				minRating: query.minRating,
				inStock: query.inStock,
				isFeatured: query.isFeatured,
				isActive: query.isActive,
				search: query.search,
			},
			skip,
			limit,
			{
				sortBy: query.sortBy,
				sortOrder: query.sortOrder,
			},
		);

		const pages = Math.ceil(total / limit);

		return {
			data: products.map((p) => this.mapToResponseDto(p)),
			meta: {
				total,
				page,
				limit,
				pages,
				hasNextPage: page < pages,
				hasPreviousPage: page > 1,
			},
		};
	}

	async findFeatured(limit: number = 8): Promise<ProductResponseDto[]> {
		const products = await this.productRepository.findFeatured(limit);
		return products.map((p) => this.mapToResponseDto(p));
	}

	async setFeatured(
		id: string,
		isFeatured: boolean,
	): Promise<ProductResponseDto> {
		const existing = await this.productRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Product not found');
		}

		const updated = await this.productRepository.update(id, { isFeatured });
		if (!updated) {
			throw new NotFoundException('Product not found');
		}

		return this.mapToResponseDto(updated);
	}

	private mapToResponseDto(product: ProductModel): ProductResponseDto {
		return {
			id: product.id,
			name: product.name,
			slug: product.slug,
			description: product.description,
			price: product.price,
			stock: product.stock,
			images: product.images,
			categoryId: product.categoryId,
			subcategoryId: product.subcategoryId,
			specifications: product.specifications,
			rating: product.rating,
			reviewCount: product.reviewCount,
			isFeatured: product.isFeatured,
			isActive: product.isActive,
			createdAt: product.createdAt,
			updatedAt: product.updatedAt,
		};
	}
}
