import { OrderStatus, PaymentMethod, PaymentStatus } from '../enums';

export interface OrderItemModel {
	productId: string;
	name: string;
	price: number;
	quantity: number;
	image?: string;
	subtotal: number;
}

export interface AddressSnapshotModel {
	name: string;
	address: string;
	details?: string;
	city: string;
	state: string;
	country: string;
	postalCode?: string;
	latitude?: number;
	longitude?: number;
}

export interface OrderCustomerModel {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	phone?: string;
}

export interface OrderModel {
	id: string;
	userId: string;
	customer?: OrderCustomerModel;
	items: OrderItemModel[];
	subtotal: number;
	shippingCost: number;
	total: number;
	status: OrderStatus;
	paymentMethod: PaymentMethod;
	paymentStatus: PaymentStatus;
	shippingAddress: AddressSnapshotModel;
	trackingNumber?: string;
	shippingCarrier?: string;
	notes?: string;
	cancelledReason?: string;
	createdAt: Date;
	updatedAt: Date;
}

export interface OrdersFilterModel {
	userId?: string;
	status?: OrderStatus;
	paymentStatus?: PaymentStatus;
	paymentMethod?: PaymentMethod;
	search?: string;
	startDate?: Date;
	endDate?: Date;
}
