import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Order, OrderSchema } from '../../database/schemas/order.schema';
import { OrderRepository } from '../../repositories/order.repository';
import { OrdersService } from '../../services/orders.service';
import { OrdersController } from '../../controllers/orders.controller';
import { CartModule } from '../cart/cart.module';
import { ProductsModule } from '../products/products.module';
import { AddressesModule } from '../addresses/addresses.module';

@Module({
	imports: [
		MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
		CartModule,
		ProductsModule,
		forwardRef(() => AddressesModule),
	],
	controllers: [OrdersController],
	providers: [OrderRepository, OrdersService],
	exports: [OrderRepository, OrdersService],
})
export class OrdersModule {}
