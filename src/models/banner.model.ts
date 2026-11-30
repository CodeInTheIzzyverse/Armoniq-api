export interface BannerModel {
	id: string;
	title: string;
	description?: string;
	image: string;
	link?: string;
	position: number;
	isActive: boolean;
	startAt?: Date;
	endAt?: Date;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateBannerModel {
	title: string;
	description?: string;
	image: string;
	link?: string;
	position?: number;
	isActive?: boolean;
	startAt?: Date;
	endAt?: Date;
}

export type UpdateBannerModel = Partial<CreateBannerModel>;
