export interface ProductImageModel {
	url: string;
	publicId: string;
	alt?: string;
	order: number;
	width?: number;
	height?: number;
	format?: string;
	bytes?: number;
	resourceType?: string;
}

export interface ProductModel {
	id: string;
	name: string;
	slug: string;
	description?: string;
	price: number;
	stock: number;
	images: ProductImageModel[];
	categoryId: string;
	subcategoryId?: string;
	specifications?: Record<string, unknown>;
	rating: number;
	reviewCount: number;
	isFeatured: boolean;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateProductModel {
	name: string;
	slug: string;
	description?: string;
	price: number;
	stock: number;
	images?: ProductImageModel[];
	categoryId: string;
	subcategoryId?: string;
	specifications?: Record<string, unknown>;
	isFeatured?: boolean;
	isActive?: boolean;
}

export interface UpdateProductModel {
	name?: string;
	slug?: string;
	description?: string;
	price?: number;
	stock?: number;
	images?: ProductImageModel[];
	categoryId?: string;
	subcategoryId?: string;
	specifications?: Record<string, unknown>;
	rating?: number;
	reviewCount?: number;
	isFeatured?: boolean;
	isActive?: boolean;
}

export interface ProductFilter {
	categoryId?: string;
	subcategoryId?: string;
	minPrice?: number;
	maxPrice?: number;
	minRating?: number;
	inStock?: boolean;
	isFeatured?: boolean;
	isActive?: boolean;
	search?: string;
}

export interface ProductSort {
	sortBy?: 'price' | 'rating' | 'name' | 'createdAt';
	sortOrder?: 'asc' | 'desc';
}
