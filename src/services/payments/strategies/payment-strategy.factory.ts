import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentMethod, PaymentProvider } from '../../../enums';
import { CashOnDeliveryStrategy } from './cash-on-delivery.strategy';
import { IPaymentStrategy } from './payment-strategy.interface';
import { WompiStrategy } from './wompi.strategy';

@Injectable()
export class PaymentStrategyFactory {
	private readonly strategies: Map<PaymentMethod, IPaymentStrategy>;

	constructor(
		private readonly cashOnDeliveryStrategy: CashOnDeliveryStrategy,
		private readonly wompiStrategy: WompiStrategy,
	) {
		this.strategies = new Map<PaymentMethod, IPaymentStrategy>([
			[PaymentMethod.CASH_ON_DELIVERY, this.cashOnDeliveryStrategy],
			[PaymentMethod.WOMPI, this.wompiStrategy],
		]);
	}

	getStrategy(method: PaymentMethod): IPaymentStrategy {
		const strategy = this.strategies.get(method);
		if (!strategy) {
			throw new BadRequestException(
				`Unsupported payment method: "${method}"`,
			);
		}
		return strategy;
	}

	getStrategyByProvider(provider: PaymentProvider): IPaymentStrategy {
		for (const strategy of this.strategies.values()) {
			if (strategy.provider === provider) {
				return strategy;
			}
		}
		throw new BadRequestException(
			`Unsupported payment provider: "${provider}"`,
		);
	}
}
