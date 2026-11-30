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
	});

	describe('geocode', () => {
		it('should return coordinates and formatted address when Google Maps returns results', async () => {
			const mockResponse = {
				data: {
					status: 'OK',
					results: [
						{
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

	describe('validateAddress', () => {
		it('should return invalid when address is empty', async () => {
			const result = await service.validateAddress({ address: '' });
			expect(result.isValid).toBe(false);
			expect(result.message).toContain('Address must not be empty');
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
