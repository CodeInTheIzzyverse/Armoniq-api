import { Injectable } from '@nestjs/common';
import {
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../../../enums';
import { PaymentRepository } from '../../../repositories/payment.repository';
import {
	IPaymentStrategy,
	PaymentStrategyInput,
	PaymentStrategyOutput,
} from './payment-strategy.interface';

@Injectable()
export class CashOnDeliveryStrategy implements IPaymentStrategy {
	readonly provider = PaymentProvider.CASH_ON_DELIVERY;
	readonly method = PaymentMethod.CASH_ON_DELIVERY;

	constructor(private readonly paymentRepository: PaymentRepository) {}

	async initiate(
		input: PaymentStrategyInput,
	): Promise<PaymentStrategyOutput> {
		const { order } = input;
		const reference = `COD-${order.id}-${Date.now()}`;

		const payment = await this.paymentRepository.create({
			orderId: order.id,
			userId: order.userId,
			provider: PaymentProvider.CASH_ON_DELIVERY,
			method: PaymentMethodType.CASH_ON_DELIVERY,
			amount: order.total,
			currency: 'COP',
			status: PaymentStatusType.PENDING,
			reference,
		});

		return {
			payment,
			instructions:
				'Cash on delivery: Payment will be collected in cash upon physical delivery. Please have the exact amount ready.',
		};
	}
}
