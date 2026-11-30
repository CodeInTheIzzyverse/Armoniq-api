import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Payment, PaymentSchema } from '../../database/schemas/payment.schema';
import { Order, OrderSchema } from '../../database/schemas/order.schema';
import { User, UserSchema } from '../../database/schemas/user.schema';
import { PaymentRepository } from '../../repositories/payment.repository';
import { OrderRepository } from '../../repositories/order.repository';
import { UserRepository } from '../../repositories/user.repository';
import { WompiService } from '../../integrations/wompi/wompi.service';
import {
	CashOnDeliveryStrategy,
	PaymentStrategyFactory,
	WompiStrategy,
} from '../../services/payments/strategies';
import { PaymentsService } from '../../services/payments.service';
import { PaymentsController } from '../../controllers/payments.controller';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Payment.name, schema: PaymentSchema },
			{ name: Order.name, schema: OrderSchema },
			{ name: User.name, schema: UserSchema },
		]),
	],
	controllers: [PaymentsController],
	providers: [
		PaymentRepository,
		OrderRepository,
		UserRepository,
		WompiService,
		CashOnDeliveryStrategy,
		WompiStrategy,
		PaymentStrategyFactory,
		PaymentsService,
	],
	exports: [PaymentsService, PaymentRepository, WompiService],
})
export class PaymentsModule {}
