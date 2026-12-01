import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Address, AddressDocument } from '../database/schemas/address.schema';
import {
	AddressModel,
	CreateAddressModel,
	UpdateAddressModel,
} from '../models/address.model';

@Injectable()
export class AddressRepository {
	private readonly logger = new Logger(AddressRepository.name);

	constructor(
		@InjectModel(Address.name)
		private readonly addressModel: Model<AddressDocument>,
	) {}

	async create(data: CreateAddressModel): Promise<AddressModel> {
		const created = new this.addressModel({
			...data,
			userId: new Types.ObjectId(data.userId),
		});
		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findAllByUserId(userId: string): Promise<AddressModel[]> {
		if (!Types.ObjectId.isValid(userId)) {
			return [];
		}
		const docs = await this.addressModel
			.find({ userId: new Types.ObjectId(userId) })
			.sort({ isDefault: -1, createdAt: -1 })
			.lean()
			.exec();

		return docs.map((d) => this.mapToModel(d as AddressDocument));
	}

	async findById(id: string): Promise<AddressModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const doc = await this.addressModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc as AddressDocument) : null;
	}

	async findByIdAndUserId(
		id: string,
		userId: string,
	): Promise<AddressModel | null> {
		if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
			return null;
		}
		const doc = await this.addressModel
			.findOne({
				_id: new Types.ObjectId(id),
				userId: new Types.ObjectId(userId),
			})
			.lean()
			.exec();

		return doc ? this.mapToModel(doc as AddressDocument) : null;
	}

	async update(
		id: string,
		userId: string,
		data: UpdateAddressModel,
	): Promise<AddressModel | null> {
		if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
			return null;
		}
		const updated = await this.addressModel
			.findOneAndUpdate(
				{
					_id: new Types.ObjectId(id),
					userId: new Types.ObjectId(userId),
				},
				{ $set: data },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated as AddressDocument) : null;
	}

	async delete(id: string, userId: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
			return false;
		}
		const result = await this.addressModel
			.deleteOne({
				_id: new Types.ObjectId(id),
				userId: new Types.ObjectId(userId),
			})
			.exec();

		return result.deletedCount > 0;
	}

	async unsetDefault(userId: string): Promise<void> {
		if (!Types.ObjectId.isValid(userId)) {
			return;
		}
		await this.addressModel
			.updateMany(
				{ userId: new Types.ObjectId(userId), isDefault: true },
				{ $set: { isDefault: false } },
			)
			.exec();
	}

	async setDefault(id: string, userId: string): Promise<AddressModel | null> {
		if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
			return null;
		}
		await this.unsetDefault(userId);

		const updated = await this.addressModel
			.findOneAndUpdate(
				{
					_id: new Types.ObjectId(id),
					userId: new Types.ObjectId(userId),
				},
				{ $set: { isDefault: true } },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated as AddressDocument) : null;
	}

	async findDefaultByUserId(userId: string): Promise<AddressModel | null> {
		if (!Types.ObjectId.isValid(userId)) {
			return null;
		}
		const doc = await this.addressModel
			.findOne({
				userId: new Types.ObjectId(userId),
				isDefault: true,
			})
			.lean()
			.exec();

		return doc ? this.mapToModel(doc as AddressDocument) : null;
	}

	async countByUserId(userId: string): Promise<number> {
		if (!Types.ObjectId.isValid(userId)) {
			return 0;
		}
		return this.addressModel
			.countDocuments({ userId: new Types.ObjectId(userId) })
			.exec();
	}

	private mapToModel(doc: AddressDocument): AddressModel {
		return {
			id: doc._id.toString(),
			userId: doc.userId.toString(),
			name: doc.name,
			address: doc.address,
			details: doc.details,
			city: doc.city,
			state: doc.state,
			country: doc.country,
			postalCode: doc.postalCode,
			latitude: doc.latitude,
			longitude: doc.longitude,
			isDefault: doc.isDefault,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
		};
	}
}
