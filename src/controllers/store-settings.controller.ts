import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import {
	StoreSettingsResponseDto,
	UpdateStoreSettingsDto,
} from '../dto/store-settings';
import { StoreSettingsService } from '../services/store-settings.service';

@ApiTags('Store Settings')
@Controller(API_ROUTES.STORE_SETTINGS.BASE)
export class StoreSettingsController {
	constructor(private readonly storeSettingsService: StoreSettingsService) {}

	@Get()
	@ApiOperation({
		summary: 'Get store settings and branding (Public)',
		description:
			'Retrieve store branding configuration including store name, logos, isotipo, contact info, and social links.',
	})
	@ApiResponse({
		status: 200,
		description: 'Store branding and configuration',
		type: StoreSettingsResponseDto,
	})
	async getSettings(): Promise<StoreSettingsResponseDto> {
		return this.storeSettingsService.getSettings();
	}

	@Patch()
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Update store branding and configuration (Admin only)',
		description:
			'Update store name, slogan, description, logos (header, footer, favicon, isotipo), contact info, and social networks.',
	})
	@ApiResponse({
		status: 200,
		description: 'Store settings updated successfully',
		type: StoreSettingsResponseDto,
	})
	@ApiResponse({
		status: 401,
		description: 'Unauthorized',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 403,
		description: 'Forbidden - requires admin privileges',
		type: ApiErrorResponse,
	})
	async updateSettings(
		@Body() dto: UpdateStoreSettingsDto,
	): Promise<StoreSettingsResponseDto> {
		return this.storeSettingsService.updateSettings(dto);
	}
}
