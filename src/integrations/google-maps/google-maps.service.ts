import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
	AddressNormalizedComponentsDto,
	AddressValidationResponseDto,
	AutocompletePredictionDto,
	PlaceDetailsResponseDto,
	ValidateAddressDto,
} from '../../dto/addresses';

export interface GeocodeResult {
	latitude: number;
	longitude: number;
	formattedAddress: string;
	placeId?: string;
	components?: AddressNormalizedComponentsDto;
}

interface GoogleAddressComponent {
	long_name: string;
	short_name: string;
	types: string[];
}

interface GoogleGeocodeApiResponse {
	status: string;
	results: Array<{
		place_id?: string;
		formatted_address: string;
		geometry: {
			location: {
				lat: number;
				lng: number;
			};
		};
		address_components: GoogleAddressComponent[];
	}>;
}

interface GoogleAutocompleteApiResponse {
	status: string;
	predictions: Array<{
		place_id: string;
		description: string;
		structured_formatting?: {
			main_text: string;
			secondary_text?: string;
		};
	}>;
}

interface GooglePlaceDetailsApiResponse {
	status: string;
	result?: {
		place_id: string;
		formatted_address: string;
		geometry: {
			location: {
				lat: number;
				lng: number;
			};
		};
		address_components: GoogleAddressComponent[];
	};
}

@Injectable()
export class GoogleMapsService {
	private readonly logger = new Logger(GoogleMapsService.name);
	private readonly apiKey: string;

	constructor(private readonly configService: ConfigService) {
		this.apiKey = this.configService.get<string>('googleMaps.apiKey') || '';
	}

	hasApiKey(): boolean {
		return Boolean(this.apiKey && this.apiKey.trim().length > 0);
	}

	async geocode(
		addressString: string,
		region: string = 'co',
	): Promise<GeocodeResult | null> {
		if (!this.hasApiKey()) {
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
					region,
					language: 'es',
				},
				timeout: 5000,
			});

			const data = response.data as GoogleGeocodeApiResponse;

			if (data.status !== 'OK' || !data.results.length) {
				return null;
			}

			const first = data.results[0];
			const components = this.extractComponents(first.address_components);

			return {
				latitude: first.geometry.location.lat,
				longitude: first.geometry.location.lng,
				formattedAddress: first.formatted_address,
				placeId: first.place_id,
				components,
			};
		} catch (error) {
			this.logger.error(
				`Geocoding request failed for "${addressString}": ${(error as Error).message}`,
			);
			return null;
		}
	}

	async reverseGeocode(
		latitude: number,
		longitude: number,
	): Promise<GeocodeResult | null> {
		if (!this.hasApiKey()) {
			this.logger.debug(
				'Google Maps API key not configured; skipping reverse geocoding request',
			);
			return null;
		}

		try {
			const url = 'https://maps.googleapis.com/maps/api/geocode/json';
			const response = await axios.get(url, {
				params: {
					latlng: `${latitude},${longitude}`,
					key: this.apiKey,
					language: 'es',
				},
				timeout: 5000,
			});

			const data = response.data as GoogleGeocodeApiResponse;

			if (data.status !== 'OK' || !data.results.length) {
				return null;
			}

			const first = data.results[0];
			const components = this.extractComponents(first.address_components);

			return {
				latitude: first.geometry.location.lat,
				longitude: first.geometry.location.lng,
				formattedAddress: first.formatted_address,
				placeId: first.place_id,
				components,
			};
		} catch (error) {
			this.logger.error(
				`Reverse geocoding request failed for (${latitude}, ${longitude}): ${(error as Error).message}`,
			);
			return null;
		}
	}

	async autocomplete(
		input: string,
		options?: { sessionToken?: string; country?: string },
	): Promise<AutocompletePredictionDto[]> {
		if (!this.hasApiKey()) {
			this.logger.debug(
				'Google Maps API key not configured; returning mock/fallback autocomplete results',
			);
			return [
				{
					placeId: 'mock-place-id-1',
					description: `${input}, Bogotá, Colombia`,
					mainText: input,
					secondaryText: 'Bogotá, Colombia',
				},
			];
		}

		if (!input || input.trim().length < 2) {
			return [];
		}

		try {
			const url =
				'https://maps.googleapis.com/maps/api/place/autocomplete/json';
			const country = options?.country || 'co';
			const response = await axios.get(url, {
				params: {
					input,
					key: this.apiKey,
					language: 'es',
					components: country ? `country:${country}` : undefined,
					sessiontoken: options?.sessionToken,
				},
				timeout: 5000,
			});

			const data = response.data as GoogleAutocompleteApiResponse;

			if (data.status !== 'OK' || !data.predictions) {
				return [];
			}

			return data.predictions.map((p) => ({
				placeId: p.place_id,
				description: p.description,
				mainText: p.structured_formatting?.main_text || p.description,
				secondaryText: p.structured_formatting?.secondary_text,
			}));
		} catch (error) {
			this.logger.error(
				`Autocomplete request failed for "${input}": ${(error as Error).message}`,
			);
			return [];
		}
	}

	async getPlaceDetails(
		placeId: string,
		sessionToken?: string,
	): Promise<PlaceDetailsResponseDto | null> {
		if (!this.hasApiKey()) {
			this.logger.debug(
				'Google Maps API key not configured; skipping place details request',
			);
			return null;
		}

		try {
			const url =
				'https://maps.googleapis.com/maps/api/place/details/json';
			const response = await axios.get(url, {
				params: {
					place_id: placeId,
					fields: 'place_id,formatted_address,geometry,address_components',
					key: this.apiKey,
					language: 'es',
					sessiontoken: sessionToken,
				},
				timeout: 5000,
			});

			const data = response.data as GooglePlaceDetailsApiResponse;

			if (data.status !== 'OK' || !data.result) {
				return null;
			}

			const result = data.result;
			const components = this.extractComponents(
				result.address_components || [],
			);

			return {
				placeId: result.place_id,
				formattedAddress: result.formatted_address,
				latitude: result.geometry.location.lat,
				longitude: result.geometry.location.lng,
				components,
			};
		} catch (error) {
			this.logger.error(
				`Place details request failed for "${placeId}": ${(error as Error).message}`,
			);
			return null;
		}
	}

	async validateAddress(
		dto: ValidateAddressDto,
	): Promise<AddressValidationResponseDto> {
		const hasAddressText = Boolean(
			dto.address && dto.address.trim().length > 0,
		);
		const hasCoordinates =
			dto.latitude !== undefined && dto.longitude !== undefined;

		if (!hasAddressText && !hasCoordinates) {
			return {
				isValid: false,
				message:
					'Address must include text or valid geographic coordinates',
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

		if (this.hasApiKey()) {
			// If text address is provided, prefer forward geocoding
			if (hasAddressText) {
				const geocoded = await this.geocode(fullAddress);
				if (geocoded) {
					return {
						isValid: true,
						formattedAddress: geocoded.formattedAddress,
						latitude: geocoded.latitude,
						longitude: geocoded.longitude,
						components: geocoded.components,
						message:
							'Address validated successfully with Google Maps',
					};
				}
			}

			// If forward geocode gave no result or only coordinates were provided, try reverse geocode
			if (hasCoordinates) {
				const reverse = await this.reverseGeocode(
					dto.latitude as number,
					dto.longitude as number,
				);
				if (reverse) {
					return {
						isValid: true,
						formattedAddress: reverse.formattedAddress,
						latitude: reverse.latitude,
						longitude: reverse.longitude,
						components: reverse.components,
						message:
							'Address validated and located successfully via coordinates',
					};
				}
			}

			return {
				isValid: false,
				message:
					'Address could not be located or verified by Google Maps',
			};
		}

		// Fallback when API key is not configured (e.g. dev, testing)
		const isValidFormat =
			hasAddressText && (dto.address?.trim().length ?? 0) >= 3;
		return {
			isValid: isValidFormat,
			formattedAddress:
				fullAddress || `${dto.latitude}, ${dto.longitude}`,
			latitude: dto.latitude,
			longitude: dto.longitude,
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
		addressComponents: GoogleAddressComponent[],
	): AddressNormalizedComponentsDto {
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
