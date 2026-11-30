export interface CategoryModel {
	id: string;
	name: string;
	slug: string;
	description?: string;
	image?: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateCategoryModel {
	name: string;
	slug: string;
	description?: string;
	image?: string;
	isActive?: boolean;
}

export interface UpdateCategoryModel {
	name?: string;
	slug?: string;
	description?: string;
	image?: string;
	isActive?: boolean;
}
