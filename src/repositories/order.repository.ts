import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../database/schemas/order.schema';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../enums';
import {
	AddressSnapshotModel,
	OrderCustomerModel,
	OrderModel,
	OrdersFilterModel,
} from '../models/order.model';

@Injectable()
export class OrderRepository {
	constructor(
		@InjectModel(Order.name)
		private readonly orderModel: Model<OrderDocument>,
	) {}

	async create(
		data: Omit<OrderModel, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<OrderModel> {
		const created = new this.orderModel({
			userId: new Types.ObjectId(data.userId),
			items: data.items.map((item) => ({
				productId: new Types.ObjectId(item.productId),
				name: item.name,
				price: item.price,
				quantity: item.quantity,
				image: item.image,
				subtotal: item.subtotal,
			})),
			subtotal: data.subtotal,
			shippingCost: data.shippingCost,
			total: data.total,
			status: data.status,
			paymentMethod: data.paymentMethod,
			paymentStatus: data.paymentStatus,
			shippingAddress: data.shippingAddress,
			trackingNumber: data.trackingNumber,
			shippingCarrier: data.shippingCarrier,
			notes: data.notes,
			cancelledReason: data.cancelledReason,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<OrderModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.orderModel
			.findById(id)
			.populate('userId', 'firstName lastName email phone')
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findAll(
		filter: OrdersFilterModel = {},
		page: number = 1,
		limit: number = 10,
		sortBy: 'createdAt' | 'total' | 'status' = 'createdAt',
		sortOrder: 'asc' | 'desc' = 'desc',
	): Promise<{ items: OrderModel[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.userId && Types.ObjectId.isValid(filter.userId)) {
			query.userId = new Types.ObjectId(filter.userId);
		}
		if (filter.status) {
			query.status = filter.status;
		}
		if (filter.paymentStatus) {
			query.paymentStatus = filter.paymentStatus;
		}
		if (filter.paymentMethod) {
			query.paymentMethod = filter.paymentMethod;
		}
		if (filter.search) {
			const searchRegex = new RegExp(filter.search.trim(), 'i');
			if (Types.ObjectId.isValid(filter.search.trim())) {
				query.$or = [
					{ _id: new Types.ObjectId(filter.search.trim()) },
					{ trackingNumber: searchRegex },
				];
			} else {
				query.trackingNumber = searchRegex;
			}
		}

		const skip = (page - 1) * limit;
		const sortOption: Record<string, 1 | -1> = {
			[sortBy]: sortOrder === 'asc' ? 1 : -1,
		};

		const [docs, total] = await Promise.all([
			this.orderModel
				.find(query)
				.populate('userId', 'firstName lastName email phone')
				.sort(sortOption)
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.orderModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async update(
		id: string,
		data: Partial<OrderModel>,
	): Promise<OrderModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;
		delete updateData.userId;
		delete updateData.customer;

		const updated = await this.orderModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.populate('userId', 'firstName lastName email phone')
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async countByUserId(userId: string): Promise<number> {
		if (!Types.ObjectId.isValid(userId)) {
			return 0;
		}
		return this.orderModel
			.countDocuments({ userId: new Types.ObjectId(userId) })
			.exec();
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		userId:
			| Types.ObjectId
			| string
			| {
					_id: Types.ObjectId | string;
					firstName: string;
					lastName: string;
					email: string;
					phone?: string;
			  };
		items?: Array<{
			productId: Types.ObjectId | string;
			name: string;
			price: number;
			quantity: number;
			image?: string;
			subtotal: number;
		}>;
		subtotal: number;
		shippingCost?: number;
		total: number;
		status: OrderStatus;
		paymentMethod: PaymentMethod;
		paymentStatus: PaymentStatus;
		shippingAddress: AddressSnapshotModel;
		trackingNumber?: string;
		shippingCarrier?: string;
		notes?: string;
		cancelledReason?: string;
		createdAt?: Date;
		updatedAt?: Date;
	}): OrderModel {
		let userIdStr = '';
		let customer: OrderCustomerModel | undefined;

		if (
			typeof rawDoc.userId === 'object' &&
			rawDoc.userId !== null &&
			'firstName' in rawDoc.userId
		) {
			userIdStr = rawDoc.userId._id.toString();
			customer = {
				id: userIdStr,
				firstName: rawDoc.userId.firstName,
				lastName: rawDoc.userId.lastName,
				email: rawDoc.userId.email,
				phone: rawDoc.userId.phone,
			};
		} else if (rawDoc.userId) {
			userIdStr = rawDoc.userId.toString();
		}

		return {
			id: rawDoc._id.toString(),
			userId: userIdStr,
			customer,
			items: (rawDoc.items ?? []).map((item) => ({
				productId: item.productId.toString(),
				name: item.name,
				price: item.price,
				quantity: item.quantity,
				image: item.image,
				subtotal: item.subtotal,
			})),
			subtotal: rawDoc.subtotal,
			shippingCost: rawDoc.shippingCost ?? 0,
			total: rawDoc.total,
			status: rawDoc.status,
			paymentMethod: rawDoc.paymentMethod,
			paymentStatus: rawDoc.paymentStatus,
			shippingAddress: rawDoc.shippingAddress,
			trackingNumber: rawDoc.trackingNumber,
			shippingCarrier: rawDoc.shippingCarrier,
			notes: rawDoc.notes,
			cancelledReason: rawDoc.cancelledReason,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
