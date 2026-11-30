export interface AddressModel {
	id: string;
	userId: string;
	name: string;
	address: string;
	details?: string;
	city: string;
	state: string;
	country: string;
	postalCode?: string;
	latitude?: number;
	longitude?: number;
	isDefault: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreateAddressModel {
	userId: string;
	name: string;
	address: string;
	details?: string;
	city: string;
	state: string;
	country: string;
	postalCode?: string;
	latitude?: number;
	longitude?: number;
	isDefault?: boolean;
}

export interface UpdateAddressModel {
	name?: string;
	address?: string;
	details?: string;
	city?: string;
	state?: string;
	country?: string;
	postalCode?: string;
	latitude?: number;
	longitude?: number;
	isDefault?: boolean;
}
