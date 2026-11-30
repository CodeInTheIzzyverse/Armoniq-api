import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	Logger,
	NotFoundException,
} from '@nestjs/common';
import {
	OrderStatus,
	PaymentStatus,
	PaymentStatusType,
	UserRole,
} from '../enums';
import {
	InitiatePaymentDto,
	PaymentResponseDto,
	WompiCheckoutInfoDto,
	WompiWebhookPayloadDto,
} from '../dto/payments';
import { WompiService } from '../integrations/wompi/wompi.service';
import { PaymentModel } from '../models/payment.model';
import { OrderRepository } from '../repositories/order.repository';
import { PaymentRepository } from '../repositories/payment.repository';
import { UserRepository } from '../repositories/user.repository';
import { PaymentStrategyFactory } from './payments/strategies';

@Injectable()
export class PaymentsService {
	private readonly logger = new Logger(PaymentsService.name);

	constructor(
		private readonly paymentRepository: PaymentRepository,
		private readonly orderRepository: OrderRepository,
		private readonly userRepository: UserRepository,
		private readonly wompiService: WompiService,
		private readonly strategyFactory: PaymentStrategyFactory,
	) {}

	async initiatePayment(
		userId: string,
		dto: InitiatePaymentDto,
	): Promise<PaymentResponseDto> {
		const order = await this.orderRepository.findById(dto.orderId);
		if (!order) {
			throw new NotFoundException(
				`Order with ID "${dto.orderId}" not found`,
			);
		}

		if (order.userId !== userId) {
			throw new ForbiddenException(
				'You do not have permission to pay for this order',
			);
		}

		if (order.status === OrderStatus.CANCELLED) {
			throw new BadRequestException(
				'Cannot initiate payment for a cancelled order',
			);
		}

		if (order.paymentStatus === PaymentStatus.COMPLETED) {
			throw new BadRequestException('Order is already paid');
		}

		const user = await this.userRepository.findById(userId);
		const customerEmail =
			user?.email ?? order.customer?.email ?? 'customer@armoniq.com';
		const customerName = user
			? `${user.firstName} ${user.lastName}`.trim()
			: `${order.customer?.firstName ?? ''} ${order.customer?.lastName ?? ''}`.trim() ||
				'Valued Customer';

		const strategy = this.strategyFactory.getStrategy(order.paymentMethod);
		const output = await strategy.initiate({
			order,
			customerEmail,
			customerName,
			redirectUrl: dto.redirectUrl,
		});

		return this.mapToResponseDto(output.payment, {
			wompiCheckout: output.wompiCheckout,
			instructions: output.instructions,
		});
	}

	async getPaymentById(
		paymentId: string,
		userId: string,
		role?: UserRole,
	): Promise<PaymentResponseDto> {
		const payment = await this.paymentRepository.findById(paymentId);
		if (!payment) {
			throw new NotFoundException(
				`Payment with ID "${paymentId}" not found`,
			);
		}

		if (payment.userId !== userId && role !== UserRole.ADMIN) {
			throw new ForbiddenException(
				'You do not have permission to view this payment',
			);
		}

		return this.mapToResponseDto(payment);
	}

	async getPaymentsByOrderId(
		orderId: string,
		userId: string,
		role?: UserRole,
	): Promise<PaymentResponseDto[]> {
		const order = await this.orderRepository.findById(orderId);
		if (!order) {
			throw new NotFoundException(`Order with ID "${orderId}" not found`);
		}

		if (order.userId !== userId && role !== UserRole.ADMIN) {
			throw new ForbiddenException(
				'You do not have permission to view payments for this order',
			);
		}

		const payments = await this.paymentRepository.findByOrderId(orderId);
		return payments.map((p) => this.mapToResponseDto(p));
	}

	async processWompiWebhook(
		payload: WompiWebhookPayloadDto,
	): Promise<{ success: boolean; message: string }> {
		const isValidSignature =
			this.wompiService.verifyWebhookSignature(payload);
		if (!isValidSignature) {
			this.logger.warn(
				'Invalid Wompi webhook signature received. Request rejected.',
			);
			throw new BadRequestException('Invalid webhook signature');
		}

		if (
			payload.event !== 'transaction.updated' &&
			!payload.event.startsWith('transaction.')
		) {
			this.logger.log(
				`Ignoring unsupported Wompi event: ${payload.event}`,
			);
			return { success: true, message: `Event ${payload.event} ignored` };
		}

		const transaction = payload.data?.transaction;
		if (!transaction) {
			this.logger.warn('Webhook payload missing transaction object');
			return { success: true, message: 'Missing transaction data' };
		}

		const { id: transactionId, reference, status } = transaction;

		const payment = await this.paymentRepository.findByReference(reference);
		if (!payment) {
			this.logger.warn(
				`No payment found for Wompi reference "${reference}". Webhook acknowledged without changes.`,
			);
			return {
				success: true,
				message: `Payment reference "${reference}" not found`,
			};
		}

		// Idempotency check: if payment is already COMPLETED, do not re-process
		if (payment.status === PaymentStatusType.COMPLETED) {
			this.logger.log(
				`Payment "${payment.id}" is already COMPLETED. Ignoring webhook duplicate.`,
			);
			return {
				success: true,
				message: 'Payment already processed and completed',
			};
		}

		let newPaymentStatus: PaymentStatusType = payment.status;
		let newOrderPaymentStatus: PaymentStatus | undefined;
		let newOrderStatus: OrderStatus | undefined;
		let paidAt: Date | undefined;

		const upperStatus = (status ?? '').toUpperCase();

		switch (upperStatus) {
			case 'APPROVED':
				newPaymentStatus = PaymentStatusType.COMPLETED;
				newOrderPaymentStatus = PaymentStatus.COMPLETED;
				newOrderStatus = OrderStatus.CONFIRMED;
				paidAt = new Date();
				break;
			case 'DECLINED':
				newPaymentStatus = PaymentStatusType.FAILED;
				newOrderPaymentStatus = PaymentStatus.FAILED;
				break;
			case 'VOIDED':
				newPaymentStatus = PaymentStatusType.REFUNDED;
				newOrderPaymentStatus = PaymentStatus.REFUNDED;
				break;
			case 'ERROR':
				newPaymentStatus = PaymentStatusType.FAILED;
				newOrderPaymentStatus = PaymentStatus.FAILED;
				break;
			case 'PENDING':
				newPaymentStatus = PaymentStatusType.PENDING;
				break;
			default:
				this.logger.warn(`Unknown Wompi transaction status: ${status}`);
				break;
		}

		await this.paymentRepository.update(payment.id, {
			status: newPaymentStatus,
			transactionId,
			providerResponse: payload as unknown as Record<string, unknown>,
			paidAt,
		});

		if (newOrderPaymentStatus) {
			const orderUpdate: Record<string, unknown> = {
				paymentStatus: newOrderPaymentStatus,
			};

			if (newOrderStatus) {
				orderUpdate.status = newOrderStatus;
			}

			await this.orderRepository.update(payment.orderId, orderUpdate);
		}

		this.logger.log(
			`Processed Wompi webhook for payment ${payment.id}: status changed from ${payment.status} to ${newPaymentStatus}`,
		);

		return {
			success: true,
			message: `Payment ${payment.id} status updated to ${newPaymentStatus}`,
		};
	}

	private mapToResponseDto(
		payment: PaymentModel,
		extra?: {
			wompiCheckout?: WompiCheckoutInfoDto;
			instructions?: string;
		},
	): PaymentResponseDto {
		return {
			id: payment.id,
			orderId: payment.orderId,
			userId: payment.userId,
			provider: payment.provider,
			method: payment.method,
			amount: payment.amount,
			currency: payment.currency,
			status: payment.status,
			transactionId: payment.transactionId,
			reference: payment.reference,
			paidAt: payment.paidAt,
			wompiCheckout: extra?.wompiCheckout,
			instructions: extra?.instructions,
			createdAt: payment.createdAt,
			updatedAt: payment.updatedAt,
		};
	}
}
