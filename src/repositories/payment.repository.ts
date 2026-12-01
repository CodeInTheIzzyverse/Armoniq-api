import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Payment, PaymentDocument } from '../database/schemas/payment.schema';
import {
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../enums';
import { CreatePaymentModel, PaymentModel } from '../models/payment.model';

@Injectable()
export class PaymentRepository {
	constructor(
		@InjectModel(Payment.name)
		private readonly paymentModel: Model<PaymentDocument>,
	) {}

	async create(data: CreatePaymentModel): Promise<PaymentModel> {
		const created = new this.paymentModel({
			orderId: new Types.ObjectId(data.orderId),
			userId: new Types.ObjectId(data.userId),
			provider: data.provider,
			method: data.method,
			amount: data.amount,
			currency: data.currency ?? 'COP',
			status: data.status ?? PaymentStatusType.PENDING,
			transactionId: data.transactionId,
			reference: data.reference,
			providerResponse: data.providerResponse,
			paidAt: data.paidAt,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<PaymentModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.paymentModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc) : null;
	}

	async findByReference(reference: string): Promise<PaymentModel | null> {
		const doc = await this.paymentModel
			.findOne({ reference })
			.lean()
			.exec();
		return doc ? this.mapToModel(doc) : null;
	}

	async findByOrderId(orderId: string): Promise<PaymentModel[]> {
		if (!Types.ObjectId.isValid(orderId)) {
			return [];
		}

		const docs = await this.paymentModel
			.find({ orderId: new Types.ObjectId(orderId) })
			.sort({ createdAt: -1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc));
	}

	async findByTransactionId(
		transactionId: string,
	): Promise<PaymentModel | null> {
		const doc = await this.paymentModel
			.findOne({ transactionId })
			.lean()
			.exec();
		return doc ? this.mapToModel(doc) : null;
	}

	async update(
		id: string,
		data: Partial<PaymentModel>,
	): Promise<PaymentModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;
		delete updateData.orderId;
		delete updateData.userId;

		const updated = await this.paymentModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async updateByReference(
		reference: string,
		data: Partial<PaymentModel>,
	): Promise<PaymentModel | null> {
		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;
		delete updateData.orderId;
		delete updateData.userId;
		delete updateData.reference;

		const updated = await this.paymentModel
			.findOneAndUpdate(
				{ reference },
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		orderId: Types.ObjectId | string;
		userId: Types.ObjectId | string;
		provider: PaymentProvider;
		method: PaymentMethodType;
		amount: number;
		currency: string;
		status: PaymentStatusType;
		transactionId?: string;
		reference: string;
		providerResponse?: Record<string, unknown>;
		paidAt?: Date;
		createdAt?: Date;
		updatedAt?: Date;
	}): PaymentModel {
		return {
			id: rawDoc._id.toString(),
			orderId: rawDoc.orderId.toString(),
			userId: rawDoc.userId.toString(),
			provider: rawDoc.provider,
			method: rawDoc.method,
			amount: rawDoc.amount,
			currency: rawDoc.currency,
			status: rawDoc.status,
			transactionId: rawDoc.transactionId,
			reference: rawDoc.reference,
			providerResponse: rawDoc.providerResponse,
			paidAt: rawDoc.paidAt,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
