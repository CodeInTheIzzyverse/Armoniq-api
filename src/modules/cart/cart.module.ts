import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Cart, CartSchema } from '../../database/schemas/cart.schema';
import { CartRepository } from '../../repositories/cart.repository';
import { CartService } from '../../services/cart.service';
import { CartController } from '../../controllers/cart.controller';
import { ProductsModule } from '../products/products.module';

@Module({
	imports: [
		MongooseModule.forFeature([{ name: Cart.name, schema: CartSchema }]),
		ProductsModule,
	],
	controllers: [CartController],
	providers: [CartRepository, CartService],
	exports: [CartRepository, CartService],
})
export class CartModule {}
