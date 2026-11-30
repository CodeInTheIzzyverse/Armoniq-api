export interface StoreContactModel {
	email?: string;
	phone?: string;
	address?: string;
}

export interface StoreSocialLinksModel {
	facebook?: string;
	instagram?: string;
	twitter?: string;
	youtube?: string;
	tiktok?: string;
}

export interface StoreSettingsModel {
	id: string;
	storeName: string;
	slogan?: string;
	description?: string;
	favicon?: string;
	headerLogo?: string;
	footerLogo?: string;
	isotipo?: string;
	contact: StoreContactModel;
	socialLinks: StoreSocialLinksModel;
	currency: string;
	createdAt: Date;
	updatedAt: Date;
}

export interface UpdateStoreSettingsModel {
	storeName?: string;
	slogan?: string;
	description?: string;
	favicon?: string;
	headerLogo?: string;
	footerLogo?: string;
	isotipo?: string;
	contact?: StoreContactModel;
	socialLinks?: StoreSocialLinksModel;
	currency?: string;
}
