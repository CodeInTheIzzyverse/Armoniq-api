import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	Optional,
} from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';
import { SubcategoryRepository } from '../repositories/subcategory.repository';
import { ProductRepository } from '../repositories/product.repository';
import {
	CategoryResponseDto,
	CreateCategoryDto,
	CreateSubcategoryDto,
	SubcategoryResponseDto,
	UpdateCategoryDto,
	UpdateSubcategoryDto,
} from '../dto/categories';
import { CategoryModel } from '../models/category.model';
import { SubcategoryModel } from '../models/subcategory.model';
import { slugify } from '../utils/slug';

@Injectable()
export class CategoriesService {
	constructor(
		private readonly categoryRepository: CategoryRepository,
		private readonly subcategoryRepository: SubcategoryRepository,
		@Optional()
		private readonly productRepository?: ProductRepository,
	) {}

	// --- Categories ---

	async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
		const slug = slugify(dto.name);
		const slugExists = await this.categoryRepository.existsBySlug(slug);
		if (slugExists) {
			throw new ConflictException(
				`Category with name/slug "${slug}" already exists`,
			);
		}

		const category = await this.categoryRepository.create({
			name: dto.name,
			slug,
			description: dto.description,
			image: dto.image,
			isActive: dto.isActive !== undefined ? dto.isActive : true,
		});

		return this.mapCategoryToDto(category);
	}

	async findAll(activeOnly: boolean = false): Promise<CategoryResponseDto[]> {
		const categories = await this.categoryRepository.findAll(activeOnly);
		return categories.map((c) => this.mapCategoryToDto(c));
	}

	async findById(id: string): Promise<CategoryResponseDto> {
		const category = await this.categoryRepository.findById(id);
		if (!category) {
			throw new NotFoundException('Category not found');
		}
		return this.mapCategoryToDto(category);
	}

	async findBySlug(slug: string): Promise<CategoryResponseDto> {
		const category = await this.categoryRepository.findBySlug(slug);
		if (!category) {
			throw new NotFoundException('Category not found');
		}
		return this.mapCategoryToDto(category);
	}

	async update(
		id: string,
		dto: UpdateCategoryDto,
	): Promise<CategoryResponseDto> {
		const existing = await this.categoryRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Category not found');
		}

		let slug = existing.slug;
		if (dto.name && dto.name !== existing.name) {
			slug = slugify(dto.name);
			const slugExists = await this.categoryRepository.existsBySlug(
				slug,
				id,
			);
			if (slugExists) {
				throw new ConflictException(
					`Category with name/slug "${slug}" already exists`,
				);
			}
		}

		const updated = await this.categoryRepository.update(id, {
			...dto,
			slug,
		});

		if (!updated) {
			throw new NotFoundException('Category not found');
		}

		return this.mapCategoryToDto(updated);
	}

	async delete(id: string): Promise<{ message: string }> {
		const existing = await this.categoryRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Category not found');
		}

		const subcategoriesCount =
			await this.subcategoryRepository.countByCategoryId(id);
		if (subcategoriesCount > 0) {
			throw new BadRequestException(
				'Cannot delete category with associated subcategories. Remove or reassign them first.',
			);
		}

		if (this.productRepository) {
			const productsCount =
				await this.productRepository.countByCategoryId(id);
			if (productsCount > 0) {
				throw new BadRequestException(
					'Cannot delete category with associated products. Remove or reassign them first.',
				);
			}
		}

		await this.categoryRepository.delete(id);
		return { message: 'Category deleted successfully' };
	}

	// --- Subcategories ---

	async createSubcategory(
		dto: CreateSubcategoryDto,
	): Promise<SubcategoryResponseDto> {
		const parentExists = await this.categoryRepository.existsById(
			dto.categoryId,
		);
		if (!parentExists) {
			throw new BadRequestException(
				`Parent category with ID "${dto.categoryId}" not found`,
			);
		}

		const slug = slugify(dto.name);
		const slugExists = await this.subcategoryRepository.existsBySlug(slug);
		if (slugExists) {
			throw new ConflictException(
				`Subcategory with name/slug "${slug}" already exists`,
			);
		}

		const subcategory = await this.subcategoryRepository.create({
			name: dto.name,
			slug,
			categoryId: dto.categoryId,
			description: dto.description,
			image: dto.image,
			isActive: dto.isActive !== undefined ? dto.isActive : true,
		});

		return this.mapSubcategoryToDto(subcategory);
	}

	async findAllSubcategories(
		activeOnly: boolean = false,
		categoryId?: string,
	): Promise<SubcategoryResponseDto[]> {
		const subcategories = await this.subcategoryRepository.findAll(
			activeOnly,
			categoryId,
		);
		return subcategories.map((s) => this.mapSubcategoryToDto(s));
	}

	async findSubcategoryById(id: string): Promise<SubcategoryResponseDto> {
		const subcategory = await this.subcategoryRepository.findById(id);
		if (!subcategory) {
			throw new NotFoundException('Subcategory not found');
		}
		return this.mapSubcategoryToDto(subcategory);
	}

	async findSubcategoryBySlug(slug: string): Promise<SubcategoryResponseDto> {
		const subcategory = await this.subcategoryRepository.findBySlug(slug);
		if (!subcategory) {
			throw new NotFoundException('Subcategory not found');
		}
		return this.mapSubcategoryToDto(subcategory);
	}

	async findSubcategoriesByCategoryId(
		categoryId: string,
		activeOnly: boolean = false,
	): Promise<SubcategoryResponseDto[]> {
		const parentExists =
			await this.categoryRepository.existsById(categoryId);
		if (!parentExists) {
			throw new NotFoundException('Category not found');
		}
		const subcategories = await this.subcategoryRepository.findByCategoryId(
			categoryId,
			activeOnly,
		);
		return subcategories.map((s) => this.mapSubcategoryToDto(s));
	}

	async updateSubcategory(
		id: string,
		dto: UpdateSubcategoryDto,
	): Promise<SubcategoryResponseDto> {
		const existing = await this.subcategoryRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Subcategory not found');
		}

		if (dto.categoryId) {
			const parentExists = await this.categoryRepository.existsById(
				dto.categoryId,
			);
			if (!parentExists) {
				throw new BadRequestException(
					`Parent category with ID "${dto.categoryId}" not found`,
				);
			}
		}

		let slug = existing.slug;
		if (dto.name && dto.name !== existing.name) {
			slug = slugify(dto.name);
			const slugExists = await this.subcategoryRepository.existsBySlug(
				slug,
				id,
			);
			if (slugExists) {
				throw new ConflictException(
					`Subcategory with name/slug "${slug}" already exists`,
				);
			}
		}

		const updated = await this.subcategoryRepository.update(id, {
			...dto,
			slug,
		});

		if (!updated) {
			throw new NotFoundException('Subcategory not found');
		}

		return this.mapSubcategoryToDto(updated);
	}

	async deleteSubcategory(id: string): Promise<{ message: string }> {
		const existing = await this.subcategoryRepository.findById(id);
		if (!existing) {
			throw new NotFoundException('Subcategory not found');
		}

		if (this.productRepository) {
			const productsCount =
				await this.productRepository.countBySubcategoryId(id);
			if (productsCount > 0) {
				throw new BadRequestException(
					'Cannot delete subcategory with associated products. Remove or reassign them first.',
				);
			}
		}

		await this.subcategoryRepository.delete(id);
		return { message: 'Subcategory deleted successfully' };
	}

	private mapCategoryToDto(category: CategoryModel): CategoryResponseDto {
		return {
			id: category.id,
			name: category.name,
			slug: category.slug,
			description: category.description,
			image: category.image,
			isActive: category.isActive,
			createdAt: category.createdAt,
			updatedAt: category.updatedAt,
		};
	}

	private mapSubcategoryToDto(
		subcategory: SubcategoryModel,
	): SubcategoryResponseDto {
		return {
			id: subcategory.id,
			name: subcategory.name,
			slug: subcategory.slug,
			categoryId: subcategory.categoryId,
			description: subcategory.description,
			image: subcategory.image,
			isActive: subcategory.isActive,
			createdAt: subcategory.createdAt,
			updatedAt: subcategory.updatedAt,
		};
	}
}
