import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { GoogleMapsService } from '../../../src/integrations/google-maps/google-maps.service';

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock('axios', () => ({
	default: {
		get: mockGet,
	},
}));

describe('GoogleMapsService', () => {
	let service: GoogleMapsService;

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				GoogleMapsService,
				{
					provide: ConfigService,
					useValue: {
						get: vi.fn((key: string) => {
							if (key === 'googleMaps.apiKey') {
								return 'test-api-key';
							}
							return null;
						}),
					},
				},
			],
		}).compile();

		service = module.get<GoogleMapsService>(GoogleMapsService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
		expect(service.hasApiKey()).toBe(true);
	});

	describe('geocode', () => {
		it('should return coordinates and formatted address when Google Maps returns results', async () => {
			const mockResponse = {
				data: {
					status: 'OK',
					results: [
						{
							place_id: 'place-id-123',
							formatted_address:
								'Cl. 100 #15-20, Bogotá, Colombia',
							geometry: {
								location: {
									lat: 4.68541,
									lng: -74.05372,
								},
							},
							address_components: [
								{
									long_name: '15-20',
									short_name: '15-20',
									types: ['street_number'],
								},
								{
									long_name: 'Calle 100',
									short_name: 'Cl. 100',
									types: ['route'],
								},
								{
									long_name: 'Bogotá',
									short_name: 'Bogotá',
									types: ['locality'],
								},
								{
									long_name: 'Bogotá',
									short_name: 'DC',
									types: ['administrative_area_level_1'],
								},
								{
									long_name: 'Colombia',
									short_name: 'CO',
									types: ['country'],
								},
								{
									long_name: '110221',
									short_name: '110221',
									types: ['postal_code'],
								},
							],
						},
					],
				},
			};

			mockGet.mockResolvedValueOnce(mockResponse);

			const result = await service.geocode('Calle 100 #15-20, Bogotá');

			expect(result).toBeDefined();
			expect(result?.latitude).toBe(4.68541);
			expect(result?.longitude).toBe(-74.05372);
			expect(result?.placeId).toBe('place-id-123');
			expect(result?.formattedAddress).toBe(
				'Cl. 100 #15-20, Bogotá, Colombia',
			);
			expect(result?.components?.city).toBe('Bogotá');
			expect(result?.components?.country).toBe('Colombia');
		});

		it('should return null when geocoding status is ZERO_RESULTS', async () => {
			mockGet.mockResolvedValueOnce({
				data: { status: 'ZERO_RESULTS', results: [] },
			});

			const result = await service.geocode('Unknown Address 12345');
			expect(result).toBeNull();
		});

		it('should return null and handle errors gracefully when axios fails', async () => {
			mockGet.mockRejectedValueOnce(new Error('Network error'));

			const result = await service.geocode('Calle 100');
			expect(result).toBeNull();
		});

		it('should skip geocoding and return null when apiKey is empty', async () => {
			const emptyKeyModule: TestingModule =
				await Test.createTestingModule({
					providers: [
						GoogleMapsService,
						{
							provide: ConfigService,
							useValue: {
								get: vi.fn().mockReturnValue(''),
							},
						},
					],
				}).compile();

			const noKeyService =
				emptyKeyModule.get<GoogleMapsService>(GoogleMapsService);
			const result = await noKeyService.geocode('Any address');
			expect(result).toBeNull();
			expect(mockGet).not.toHaveBeenCalled();
		});
	});

	describe('reverseGeocode', () => {
		it('should return address data when coordinates are found', async () => {
			mockGet.mockResolvedValueOnce({
				data: {
					status: 'OK',
					results: [
						{
							place_id: 'rev-place-1',
							formatted_address:
								'Cra. 15 #85-30, Bogotá, Colombia',
							geometry: {
								location: { lat: 4.6723, lng: -74.0561 },
							},
							address_components: [
								{
									long_name: 'Carrera 15',
									short_name: 'Cra. 15',
									types: ['route'],
								},
								{
									long_name: 'Bogotá',
									short_name: 'Bogotá',
									types: ['locality'],
								},
							],
						},
					],
				},
			});

			const result = await service.reverseGeocode(4.6723, -74.0561);
			expect(result).toBeDefined();
			expect(result?.formattedAddress).toBe(
				'Cra. 15 #85-30, Bogotá, Colombia',
			);
			expect(result?.placeId).toBe('rev-place-1');
			expect(result?.latitude).toBe(4.6723);
			expect(result?.longitude).toBe(-74.0561);
		});

		it('should return null when reverse geocoding has no results', async () => {
			mockGet.mockResolvedValueOnce({
				data: { status: 'ZERO_RESULTS', results: [] },
			});

			const result = await service.reverseGeocode(0, 0);
			expect(result).toBeNull();
		});

		it('should handle errors gracefully in reverseGeocode', async () => {
			mockGet.mockRejectedValueOnce(new Error('Timeout'));

			const result = await service.reverseGeocode(4.6, -74.0);
			expect(result).toBeNull();
		});

		it('should return null when API key is not configured for reverseGeocode', async () => {
			const emptyKeyModule: TestingModule =
				await Test.createTestingModule({
					providers: [
						GoogleMapsService,
						{
							provide: ConfigService,
							useValue: { get: vi.fn().mockReturnValue('') },
						},
					],
				}).compile();

			const noKeyService =
				emptyKeyModule.get<GoogleMapsService>(GoogleMapsService);
			const result = await noKeyService.reverseGeocode(4.6, -74.0);
			expect(result).toBeNull();
		});
	});

	describe('autocomplete', () => {
		it('should return predictions when Google Maps returns predictions', async () => {
			mockGet.mockResolvedValueOnce({
				data: {
					status: 'OK',
					predictions: [
						{
							place_id: 'pred-1',
							description: 'Carrera 15, Bogotá, Colombia',
							structured_formatting: {
								main_text: 'Carrera 15',
								secondary_text: 'Bogotá, Colombia',
							},
						},
					],
				},
			});

			const result = await service.autocomplete('Carrera 15');
			expect(result).toHaveLength(1);
			expect(result[0].placeId).toBe('pred-1');
			expect(result[0].mainText).toBe('Carrera 15');
			expect(result[0].secondaryText).toBe('Bogotá, Colombia');
		});

		it('should return empty array when input is shorter than 2 characters', async () => {
			const result = await service.autocomplete('C');
			expect(result).toEqual([]);
			expect(mockGet).not.toHaveBeenCalled();
		});

		it('should return fallback predictions when API key is not configured', async () => {
			const emptyKeyModule: TestingModule =
				await Test.createTestingModule({
					providers: [
						GoogleMapsService,
						{
							provide: ConfigService,
							useValue: { get: vi.fn().mockReturnValue('') },
						},
					],
				}).compile();

			const noKeyService =
				emptyKeyModule.get<GoogleMapsService>(GoogleMapsService);
			const result = await noKeyService.autocomplete('Calle 100');
			expect(result).toHaveLength(1);
			expect(result[0].placeId).toBe('mock-place-id-1');
		});

		it('should handle API errors gracefully in autocomplete', async () => {
			mockGet.mockRejectedValueOnce(new Error('Connection error'));

			const result = await service.autocomplete('Carrera 7');
			expect(result).toEqual([]);
		});
	});

	describe('getPlaceDetails', () => {
		it('should return place details when place ID exists', async () => {
			mockGet.mockResolvedValueOnce({
				data: {
					status: 'OK',
					result: {
						place_id: 'place-detail-123',
						formatted_address:
							'Calle 100 # 15-20, Bogotá, Colombia',
						geometry: {
							location: { lat: 4.685, lng: -74.053 },
						},
						address_components: [
							{
								long_name: 'Bogotá',
								short_name: 'Bogotá',
								types: ['locality'],
							},
						],
					},
				},
			});

			const result = await service.getPlaceDetails('place-detail-123');
			expect(result).toBeDefined();
			expect(result?.placeId).toBe('place-detail-123');
			expect(result?.formattedAddress).toBe(
				'Calle 100 # 15-20, Bogotá, Colombia',
			);
			expect(result?.latitude).toBe(4.685);
		});

		it('should return null when place details status is NOT_FOUND', async () => {
			mockGet.mockResolvedValueOnce({
				data: { status: 'NOT_FOUND' },
			});

			const result = await service.getPlaceDetails('invalid-id');
			expect(result).toBeNull();
		});

		it('should handle errors in getPlaceDetails gracefully', async () => {
			mockGet.mockRejectedValueOnce(new Error('Server error'));

			const result = await service.getPlaceDetails('place-id');
			expect(result).toBeNull();
		});

		it('should return null when API key is missing in getPlaceDetails', async () => {
			const emptyKeyModule: TestingModule =
				await Test.createTestingModule({
					providers: [
						GoogleMapsService,
						{
							provide: ConfigService,
							useValue: { get: vi.fn().mockReturnValue('') },
						},
					],
				}).compile();

			const noKeyService =
				emptyKeyModule.get<GoogleMapsService>(GoogleMapsService);
			const result = await noKeyService.getPlaceDetails('any-id');
			expect(result).toBeNull();
		});
	});

	describe('validateAddress', () => {
		it('should return invalid when address has neither text nor coordinates', async () => {
			const result = await service.validateAddress({ address: '' });
			expect(result.isValid).toBe(false);
			expect(result.message).toContain('Address must include text');
		});

		it('should validate address with remote geocoding when apiKey is present', async () => {
			mockGet.mockResolvedValueOnce({
				data: {
					status: 'OK',
					results: [
						{
							formatted_address: 'Calle 100, Bogotá, Colombia',
							geometry: { location: { lat: 4.68, lng: -74.05 } },
							address_components: [
								{
									long_name: 'Bogotá',
									short_name: 'Bogotá',
									types: ['locality'],
								},
							],
						},
					],
				},
			});

			const result = await service.validateAddress({
				address: 'Calle 100',
				city: 'Bogotá',
				country: 'Colombia',
			});

			expect(result.isValid).toBe(true);
			expect(result.latitude).toBe(4.68);
			expect(result.formattedAddress).toBe('Calle 100, Bogotá, Colombia');
		});

		it('should validate address with coordinates via reverse geocoding', async () => {
			mockGet.mockResolvedValueOnce({
				data: {
					status: 'OK',
					results: [
						{
							formatted_address:
								'Carrera 7 # 71-21, Bogotá, Colombia',
							geometry: {
								location: { lat: 4.6533, lng: -74.0567 },
							},
							address_components: [
								{
									long_name: 'Bogotá',
									short_name: 'Bogotá',
									types: ['locality'],
								},
							],
						},
					],
				},
			});

			const result = await service.validateAddress({
				address: '',
				latitude: 4.6533,
				longitude: -74.0567,
			});

			expect(result.isValid).toBe(true);
			expect(result.formattedAddress).toBe(
				'Carrera 7 # 71-21, Bogotá, Colombia',
			);
			expect(result.message).toContain(
				'located successfully via coordinates',
			);
		});

		it('should return invalid when remote geocoding returns no match', async () => {
			mockGet.mockResolvedValueOnce({
				data: { status: 'ZERO_RESULTS', results: [] },
			});

			const result = await service.validateAddress({
				address: 'Nonexistent place xyz 99999',
			});

			expect(result.isValid).toBe(false);
		});

		it('should perform local format validation when apiKey is not configured', async () => {
			const emptyKeyModule: TestingModule =
				await Test.createTestingModule({
					providers: [
						GoogleMapsService,
						{
							provide: ConfigService,
							useValue: {
								get: vi.fn().mockReturnValue(''),
							},
						},
					],
				}).compile();

			const noKeyService =
				emptyKeyModule.get<GoogleMapsService>(GoogleMapsService);
			const result = await noKeyService.validateAddress({
				address: 'Calle 123 #45-67',
				city: 'Medellín',
			});

			expect(result.isValid).toBe(true);
			expect(result.formattedAddress).toContain('Calle 123 #45-67');
		});
	});
});
