import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CartDocument = Cart & Document;

@Schema({ _id: false })
export class CartItem {
	@Prop({ type: Types.ObjectId, ref: 'Product', required: true })
	productId!: Types.ObjectId;

	@Prop({ type: Number, required: true, min: 1 })
	quantity!: number;

	@Prop({ type: Number, required: true, min: 0 })
	price!: number;
}

export const CartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({
	timestamps: true,
	collection: 'carts',
})
export class Cart {
	@Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
	userId!: Types.ObjectId;

	@Prop({ type: [CartItemSchema], default: [] })
	items!: CartItem[];

	createdAt!: Date;
	updatedAt!: Date;
}

export const CartSchema = SchemaFactory.createForClass(Cart);
