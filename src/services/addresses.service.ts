import { Injectable, NotFoundException } from '@nestjs/common';
import { AddressRepository } from '../repositories/address.repository';
import {
	GeocodeResult,
	GoogleMapsService,
} from '../integrations/google-maps/google-maps.service';
import {
	AddressResponseDto,
	AddressValidationResponseDto,
	AutocompletePredictionDto,
	AutocompleteQueryDto,
	CreateAddressDto,
	GeocodeQueryDto,
	PlaceDetailsResponseDto,
	ReverseGeocodeQueryDto,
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

		let address = dto.address;
		let city = dto.city;
		let state = dto.state;
		let country = dto.country;
		let postalCode = dto.postalCode;
		let latitude = dto.latitude;
		let longitude = dto.longitude;

		const needsGeocode =
			dto.normalize || latitude === undefined || longitude === undefined;

		if (needsGeocode) {
			const query = [dto.address, dto.city, dto.state, dto.country]
				.filter(Boolean)
				.join(', ');
			const geocoded = await this.googleMapsService.geocode(query);
			if (geocoded) {
				if (latitude === undefined || dto.normalize) {
					latitude = geocoded.latitude;
				}
				if (longitude === undefined || dto.normalize) {
					longitude = geocoded.longitude;
				}
				if (dto.normalize && geocoded.components) {
					if (geocoded.components.street) {
						address = geocoded.components.street;
					}
					if (geocoded.components.city) {
						city = geocoded.components.city;
					}
					if (geocoded.components.state) {
						state = geocoded.components.state;
					}
					if (geocoded.components.country) {
						country = geocoded.components.country;
					}
					if (geocoded.components.postalCode) {
						postalCode = geocoded.components.postalCode;
					}
				}
			}
		}

		const created = await this.addressRepository.create({
			userId,
			name: dto.name,
			address,
			details: dto.details,
			city,
			state,
			country,
			postalCode,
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
		let city = dto.city;
		let state = dto.state;
		let country = dto.country;
		let postalCode = dto.postalCode;
		let address = dto.address;

		const hasAddressUpdate = Boolean(
			dto.address || dto.city || dto.state || dto.country,
		);

		if (
			dto.normalize ||
			(hasAddressUpdate &&
				dto.latitude === undefined &&
				dto.longitude === undefined)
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

				if (dto.normalize && geocoded.components) {
					if (geocoded.components.street && !dto.address) {
						address = geocoded.components.street;
					}
					if (geocoded.components.city && !dto.city) {
						city = geocoded.components.city;
					}
					if (geocoded.components.state && !dto.state) {
						state = geocoded.components.state;
					}
					if (geocoded.components.country && !dto.country) {
						country = geocoded.components.country;
					}
					if (geocoded.components.postalCode && !dto.postalCode) {
						postalCode = geocoded.components.postalCode;
					}
				}
			}
		}

		const updated = await this.addressRepository.update(id, userId, {
			...dto,
			address: address ?? dto.address,
			city: city ?? dto.city,
			state: state ?? dto.state,
			country: country ?? dto.country,
			postalCode: postalCode ?? dto.postalCode,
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

	async geocode(dto: GeocodeQueryDto): Promise<GeocodeResult | null> {
		return this.googleMapsService.geocode(dto.address, dto.region);
	}

	async reverseGeocode(
		dto: ReverseGeocodeQueryDto,
	): Promise<GeocodeResult | null> {
		return this.googleMapsService.reverseGeocode(
			dto.latitude,
			dto.longitude,
		);
	}

	async autocomplete(
		dto: AutocompleteQueryDto,
	): Promise<AutocompletePredictionDto[]> {
		return this.googleMapsService.autocomplete(dto.input, {
			sessionToken: dto.sessionToken,
			country: dto.country,
		});
	}

	async getPlaceDetails(
		placeId: string,
		sessionToken?: string,
	): Promise<PlaceDetailsResponseDto | null> {
		const details = await this.googleMapsService.getPlaceDetails(
			placeId,
			sessionToken,
		);
		if (!details) {
			throw new NotFoundException(
				`Place details not found for place ID: ${placeId}`,
			);
		}
		return details;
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
