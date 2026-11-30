import { PaymentMethod, PaymentProvider } from '../../../enums';
import { OrderModel } from '../../../models/order.model';
import { PaymentModel } from '../../../models/payment.model';
import { WompiCheckoutInfoDto } from '../../../dto/payments';

export interface PaymentStrategyInput {
	order: OrderModel;
	customerEmail: string;
	customerName: string;
	redirectUrl?: string;
}

export interface PaymentStrategyOutput {
	payment: PaymentModel;
	wompiCheckout?: WompiCheckoutInfoDto;
	instructions?: string;
}

export interface IPaymentStrategy {
	readonly provider: PaymentProvider;
	readonly method: PaymentMethod;
	initiate(input: PaymentStrategyInput): Promise<PaymentStrategyOutput>;
}
