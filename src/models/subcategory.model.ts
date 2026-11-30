export interface SubcategoryModel {
	id: string;
	name: string;
	slug: string;
	categoryId: string;
	description?: string;
	image?: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateSubcategoryModel {
	name: string;
	slug: string;
	categoryId: string;
	description?: string;
	image?: string;
	isActive?: boolean;
}

export interface UpdateSubcategoryModel {
	name?: string;
	slug?: string;
	categoryId?: string;
	description?: string;
	image?: string;
	isActive?: boolean;
}
