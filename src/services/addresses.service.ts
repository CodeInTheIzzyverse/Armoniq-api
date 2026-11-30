import { Injectable, NotFoundException } from '@nestjs/common';
import { AddressRepository } from '../repositories/address.repository';
import { GoogleMapsService } from '../integrations/google-maps/google-maps.service';
import {
	AddressResponseDto,
	AddressValidationResponseDto,
	CreateAddressDto,
	UpdateAddressDto,
	ValidateAddressDto,
} from '../dto/addresses';
import { AddressModel } from '../models/address.model';

@Injectable()
export class AddressesService {
	constructor(
		private readonly addressRepository: AddressRepository,
		private readonly googleMapsService: GoogleMapsService,
	) {}

	async create(
		userId: string,
		dto: CreateAddressDto,
	): Promise<AddressResponseDto> {
		const existingCount =
			await this.addressRepository.countByUserId(userId);
		const shouldBeDefault = dto.isDefault === true || existingCount === 0;

		if (shouldBeDefault) {
			await this.addressRepository.unsetDefault(userId);
		}

		let latitude = dto.latitude;
		let longitude = dto.longitude;

		if (latitude === undefined || longitude === undefined) {
			const query = [dto.address, dto.city, dto.state, dto.country]
				.filter(Boolean)
				.join(', ');
			const geocoded = await this.googleMapsService.geocode(query);
			if (geocoded) {
				latitude = geocoded.latitude;
				longitude = geocoded.longitude;
			}
		}

		const created = await this.addressRepository.create({
			userId,
			name: dto.name,
			address: dto.address,
			details: dto.details,
			city: dto.city,
			state: dto.state,
			country: dto.country,
			postalCode: dto.postalCode,
			latitude,
			longitude,
			isDefault: shouldBeDefault,
		});

		return this.mapToResponseDto(created);
	}

	async findAll(userId: string): Promise<AddressResponseDto[]> {
		const addresses = await this.addressRepository.findAllByUserId(userId);
		return addresses.map((a) => this.mapToResponseDto(a));
	}

	async findOne(id: string, userId: string): Promise<AddressResponseDto> {
		const address = await this.addressRepository.findByIdAndUserId(
			id,
			userId,
		);
		if (!address) {
			throw new NotFoundException('Address not found');
		}
		return this.mapToResponseDto(address);
	}

	async findDefault(userId: string): Promise<AddressResponseDto | null> {
		const defaultAddress =
			await this.addressRepository.findDefaultByUserId(userId);
		return defaultAddress ? this.mapToResponseDto(defaultAddress) : null;
	}

	async update(
		id: string,
		userId: string,
		dto: UpdateAddressDto,
	): Promise<AddressResponseDto> {
		const existing = await this.addressRepository.findByIdAndUserId(
			id,
			userId,
		);
		if (!existing) {
			throw new NotFoundException('Address not found');
		}

		if (dto.isDefault === true) {
			await this.addressRepository.unsetDefault(userId);
		}

		let latitude =
			dto.latitude !== undefined ? dto.latitude : existing.latitude;
		let longitude =
			dto.longitude !== undefined ? dto.longitude : existing.longitude;

		if (
			dto.latitude === undefined &&
			dto.longitude === undefined &&
			(dto.address || dto.city || dto.state || dto.country)
		) {
			const query = [
				dto.address || existing.address,
				dto.city || existing.city,
				dto.state || existing.state,
				dto.country || existing.country,
			]
				.filter(Boolean)
				.join(', ');
			const geocoded = await this.googleMapsService.geocode(query);
			if (geocoded) {
				latitude = geocoded.latitude;
				longitude = geocoded.longitude;
			}
		}

		const updated = await this.addressRepository.update(id, userId, {
			...dto,
			latitude,
			longitude,
		});

		if (!updated) {
			throw new NotFoundException('Address not found');
		}

		return this.mapToResponseDto(updated);
	}

	async remove(id: string, userId: string): Promise<{ message: string }> {
		const existing = await this.addressRepository.findByIdAndUserId(
			id,
			userId,
		);
		if (!existing) {
			throw new NotFoundException('Address not found');
		}

		await this.addressRepository.delete(id, userId);

		// If the deleted address was default, promote the newest remaining address to default
		if (existing.isDefault) {
			const remaining =
				await this.addressRepository.findAllByUserId(userId);
			if (remaining.length > 0) {
				await this.addressRepository.setDefault(
					remaining[0].id,
					userId,
				);
			}
		}

		return { message: 'Address deleted successfully' };
	}

	async setDefault(id: string, userId: string): Promise<AddressResponseDto> {
		const existing = await this.addressRepository.findByIdAndUserId(
			id,
			userId,
		);
		if (!existing) {
			throw new NotFoundException('Address not found');
		}

		const updated = await this.addressRepository.setDefault(id, userId);
		if (!updated) {
			throw new NotFoundException('Address not found');
		}

		return this.mapToResponseDto(updated);
	}

	async validateAddress(
		dto: ValidateAddressDto,
	): Promise<AddressValidationResponseDto> {
		return this.googleMapsService.validateAddress(dto);
	}

	private mapToResponseDto(address: AddressModel): AddressResponseDto {
		return {
			id: address.id,
			userId: address.userId,
			name: address.name,
			address: address.address,
			details: address.details,
			city: address.city,
			state: address.state,
			country: address.country,
			postalCode: address.postalCode,
			latitude: address.latitude,
			longitude: address.longitude,
			isDefault: address.isDefault,
			createdAt: address.createdAt,
			updatedAt: address.updatedAt,
		};
	}
}
