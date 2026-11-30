import { Injectable } from '@nestjs/common';
import {
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../../../enums';
import { WompiService } from '../../../integrations/wompi/wompi.service';
import { PaymentRepository } from '../../../repositories/payment.repository';
import {
	IPaymentStrategy,
	PaymentStrategyInput,
	PaymentStrategyOutput,
} from './payment-strategy.interface';

@Injectable()
export class WompiStrategy implements IPaymentStrategy {
	readonly provider = PaymentProvider.WOMPI;
	readonly method = PaymentMethod.WOMPI;

	constructor(
		private readonly paymentRepository: PaymentRepository,
		private readonly wompiService: WompiService,
	) {}

	async initiate(
		input: PaymentStrategyInput,
	): Promise<PaymentStrategyOutput> {
		const { order, redirectUrl } = input;
		const reference = this.wompiService.generateReference(order.id);
		const amountInCents = Math.round(order.total * 100);
		const currency = 'COP';

		const integritySignature =
			this.wompiService.calculateIntegritySignature(
				reference,
				amountInCents,
				currency,
			);

		const checkoutUrl = this.wompiService.buildCheckoutUrl(
			reference,
			amountInCents,
			currency,
			integritySignature,
			redirectUrl,
		);

		const payment = await this.paymentRepository.create({
			orderId: order.id,
			userId: order.userId,
			provider: PaymentProvider.WOMPI,
			method: PaymentMethodType.WOMPI,
			amount: order.total,
			currency,
			status: PaymentStatusType.PENDING,
			reference,
		});

		return {
			payment,
			wompiCheckout: {
				publicKey: this.wompiService.getPublicKey(),
				reference,
				amountInCents,
				currency,
				integritySignature,
				redirectUrl,
				checkoutUrl,
			},
			instructions:
				'Wompi payment: Complete the transaction using the secure Wompi checkout widget or checkout URL.',
		};
	}
}
