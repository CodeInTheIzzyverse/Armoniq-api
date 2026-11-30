import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { AddressesService } from '../services/addresses.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { CurrentUser } from '../decorators/current-user.decorator';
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
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { MessageResponseDto } from '../dto/auth';
import { API_ROUTES } from '../constants/routes';
import { GeocodeResult } from '../integrations/google-maps/google-maps.service';

@ApiTags('Addresses')
@Controller(API_ROUTES.ADDRESSES.BASE)
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@ApiResponse({
	status: 401,
	description: 'Unauthorized',
	type: ApiErrorResponse,
})
@ApiResponse({
	status: 403,
	description: 'Forbidden',
	type: ApiErrorResponse,
})
export class AddressesController {
	constructor(private readonly addressesService: AddressesService) {}

	@Post()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create a new customer address' })
	@ApiResponse({
		status: 201,
		description: 'Address created successfully',
		type: AddressResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Invalid input data',
		type: ApiErrorResponse,
	})
	async create(
		@CurrentUser('userId') userId: string,
		@Body() createAddressDto: CreateAddressDto,
	): Promise<AddressResponseDto> {
		return this.addressesService.create(userId, createAddressDto);
	}

	@Get()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get all saved addresses for current customer' })
	@ApiResponse({
		status: 200,
		description: 'Addresses retrieved successfully',
		type: [AddressResponseDto],
	})
	async findAll(
		@CurrentUser('userId') userId: string,
	): Promise<AddressResponseDto[]> {
		return this.addressesService.findAll(userId);
	}

	@Get('default')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get default address for current customer' })
	@ApiResponse({
		status: 200,
		description: 'Default address retrieved successfully (or null)',
		type: AddressResponseDto,
	})
	async findDefault(
		@CurrentUser('userId') userId: string,
	): Promise<AddressResponseDto | null> {
		return this.addressesService.findDefault(userId);
	}

	@Post('validate')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Validate an address and get coordinates/normalization',
	})
	@ApiResponse({
		status: 200,
		description: 'Address validation result',
		type: AddressValidationResponseDto,
	})
	async validateAddress(
		@Body() validateAddressDto: ValidateAddressDto,
	): Promise<AddressValidationResponseDto> {
		return this.addressesService.validateAddress(validateAddressDto);
	}

	@Get('geocode')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({
		summary: 'Geocode an address text into geographic coordinates',
	})
	@ApiResponse({
		status: 200,
		description: 'Geocoding result with coordinates and formatted address',
	})
	async geocode(
		@Query() query: GeocodeQueryDto,
	): Promise<GeocodeResult | null> {
		return this.addressesService.geocode(query);
	}

	@Get('reverse-geocode')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({
		summary: 'Reverse-geocode latitude and longitude into address data',
	})
	@ApiResponse({
		status: 200,
		description:
			'Reverse geocoding result with formatted address and components',
	})
	async reverseGeocode(
		@Query() query: ReverseGeocodeQueryDto,
	): Promise<GeocodeResult | null> {
		return this.addressesService.reverseGeocode(query);
	}

	@Get('autocomplete')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({
		summary: 'Get Google Maps place autocomplete suggestions',
	})
	@ApiResponse({
		status: 200,
		description: 'List of matching address predictions',
		type: [AutocompletePredictionDto],
	})
	async autocomplete(
		@Query() query: AutocompleteQueryDto,
	): Promise<AutocompletePredictionDto[]> {
		return this.addressesService.autocomplete(query);
	}

	@Get('place-details/:placeId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({
		summary: 'Get Google Maps place details by Place ID',
	})
	@ApiResponse({
		status: 200,
		description: 'Place details with coordinates and address components',
		type: PlaceDetailsResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Place details not found',
		type: ApiErrorResponse,
	})
	async getPlaceDetails(
		@Param('placeId') placeId: string,
		@Query('sessionToken') sessionToken?: string,
	): Promise<PlaceDetailsResponseDto | null> {
		return this.addressesService.getPlaceDetails(placeId, sessionToken);
	}

	@Get(':id')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get address by ID' })
	@ApiResponse({
		status: 200,
		description: 'Address retrieved successfully',
		type: AddressResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Address not found',
		type: ApiErrorResponse,
	})
	async findOne(
		@CurrentUser('userId') userId: string,
		@Param('id') id: string,
	): Promise<AddressResponseDto> {
		return this.addressesService.findOne(id, userId);
	}

	@Patch(':id')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Update an address' })
	@ApiResponse({
		status: 200,
		description: 'Address updated successfully',
		type: AddressResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Address not found',
		type: ApiErrorResponse,
	})
	async update(
		@CurrentUser('userId') userId: string,
		@Param('id') id: string,
		@Body() updateAddressDto: UpdateAddressDto,
	): Promise<AddressResponseDto> {
		return this.addressesService.update(id, userId, updateAddressDto);
	}

	@Delete(':id')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Delete an address' })
	@ApiResponse({
		status: 200,
		description: 'Address deleted successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Address not found',
		type: ApiErrorResponse,
	})
	async remove(
		@CurrentUser('userId') userId: string,
		@Param('id') id: string,
	): Promise<MessageResponseDto> {
		return this.addressesService.remove(id, userId);
	}

	@Patch(':id/default')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Set address as default' })
	@ApiResponse({
		status: 200,
		description: 'Address set as default successfully',
		type: AddressResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Address not found',
		type: ApiErrorResponse,
	})
	async setDefaultPatch(
		@CurrentUser('userId') userId: string,
		@Param('id') id: string,
	): Promise<AddressResponseDto> {
		return this.addressesService.setDefault(id, userId);
	}

	@Post(':id/default')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Set address as default (POST alternative)' })
	@ApiResponse({
		status: 200,
		description: 'Address set as default successfully',
		type: AddressResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Address not found',
		type: ApiErrorResponse,
	})
	async setDefaultPost(
		@CurrentUser('userId') userId: string,
		@Param('id') id: string,
	): Promise<AddressResponseDto> {
		return this.addressesService.setDefault(id, userId);
	}
}
