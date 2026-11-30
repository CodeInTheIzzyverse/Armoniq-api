import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
	AddressValidationResponseDto,
	ValidateAddressDto,
} from '../../dto/addresses';

export interface GeocodeResult {
	latitude: number;
	longitude: number;
	formattedAddress: string;
	components?: {
		street?: string;
		city?: string;
		state?: string;
		country?: string;
		postalCode?: string;
	};
}

@Injectable()
export class GoogleMapsService {
	private readonly logger = new Logger(GoogleMapsService.name);
	private readonly apiKey: string;

	constructor(private readonly configService: ConfigService) {
		this.apiKey = this.configService.get<string>('googleMaps.apiKey') || '';
	}

	async geocode(addressString: string): Promise<GeocodeResult | null> {
		if (!this.apiKey) {
			this.logger.debug(
				'Google Maps API key not configured; skipping geocoding request',
			);
			return null;
		}

		try {
			const url = 'https://maps.googleapis.com/maps/api/geocode/json';
			const response = await axios.get(url, {
				params: {
					address: addressString,
					key: this.apiKey,
				},
				timeout: 5000,
			});

			const data = response.data as {
				status: string;
				results: Array<{
					formatted_address: string;
					geometry: {
						location: {
							lat: number;
							lng: number;
						};
					};
					address_components: Array<{
						long_name: string;
						short_name: string;
						types: string[];
					}>;
				}>;
			};

			if (data.status !== 'OK' || !data.results.length) {
				return null;
			}

			const first = data.results[0];
			const components = this.extractComponents(first.address_components);

			return {
				latitude: first.geometry.location.lat,
				longitude: first.geometry.location.lng,
				formattedAddress: first.formatted_address,
				components,
			};
		} catch (error) {
			this.logger.error(
				`Geocoding request failed for "${addressString}": ${(error as Error).message}`,
			);
			return null;
		}
	}

	async validateAddress(
		dto: ValidateAddressDto,
	): Promise<AddressValidationResponseDto> {
		if (!dto.address || dto.address.trim().length === 0) {
			return {
				isValid: false,
				message: 'Address must not be empty',
			};
		}

		const fullAddress = [
			dto.address,
			dto.city,
			dto.state,
			dto.postalCode,
			dto.country,
		]
			.filter((part) => part && part.trim().length > 0)
			.join(', ');

		if (this.apiKey) {
			const geocoded = await this.geocode(fullAddress);
			if (geocoded) {
				return {
					isValid: true,
					formattedAddress: geocoded.formattedAddress,
					latitude: geocoded.latitude,
					longitude: geocoded.longitude,
					components: geocoded.components,
					message: 'Address validated successfully with Google Maps',
				};
			}

			return {
				isValid: false,
				message:
					'Address could not be located or verified by Google Maps',
			};
		}

		// Fallback when API key is not configured (e.g. dev, testing)
		const isValidFormat = dto.address.trim().length >= 3;
		return {
			isValid: isValidFormat,
			formattedAddress: fullAddress,
			components: {
				street: dto.address,
				city: dto.city,
				state: dto.state,
				country: dto.country,
				postalCode: dto.postalCode,
			},
			message: isValidFormat
				? 'Address format is valid (local validation)'
				: 'Address is too short or invalid',
		};
	}

	private extractComponents(
		addressComponents: Array<{
			long_name: string;
			short_name: string;
			types: string[];
		}>,
	) {
		const getComponent = (type: string) =>
			addressComponents.find((c) => c.types.includes(type))?.long_name;

		const streetNumber = getComponent('street_number');
		const route = getComponent('route');
		const street =
			[route, streetNumber].filter(Boolean).join(' ') || undefined;

		return {
			street,
			city:
				getComponent('locality') ||
				getComponent('sublocality') ||
				getComponent('administrative_area_level_2'),
			state: getComponent('administrative_area_level_1'),
			country: getComponent('country'),
			postalCode: getComponent('postal_code'),
		};
	}
}
