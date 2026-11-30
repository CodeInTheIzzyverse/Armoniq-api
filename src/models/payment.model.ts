import {
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../enums';

export interface PaymentModel {
	id: string;
	orderId: string;
	userId: string;
	provider: PaymentProvider;
	method: PaymentMethodType;
	amount: number;
	currency: string;
	status: PaymentStatusType;
	transactionId?: string;
	reference: string;
	providerResponse?: Record<string, unknown>;
	paidAt?: Date;
	createdAt: Date;
	updatedAt: Date;
}

export interface CreatePaymentModel {
	orderId: string;
	userId: string;
	provider: PaymentProvider;
	method: PaymentMethodType;
	amount: number;
	currency?: string;
	status?: PaymentStatusType;
	transactionId?: string;
	reference: string;
	providerResponse?: Record<string, unknown>;
	paidAt?: Date;
}
