export interface SlideModel {
	id: string;
	title: string;
	description?: string;
	image: string;
	link?: string;
	ctaText?: string;
	ctaLink?: string;
	order: number;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateSlideModel {
	title: string;
	description?: string;
	image: string;
	link?: string;
	ctaText?: string;
	ctaLink?: string;
	order?: number;
	isActive?: boolean;
}

export type UpdateSlideModel = Partial<CreateSlideModel>;
