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
import { UsersService } from '../services/users.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AddressResponseDto } from '../dto/addresses';
import {
	AccountDashboardDto,
	ChangePasswordDto,
	LoginAttemptResponseDto,
	LoginAttemptsQueryDto,
	UpdateProfileDto,
	UpdateUserDto,
	UsersQueryDto,
	UserResponseDto,
} from '../dto/users';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import { MessageResponseDto } from '../dto/auth';

@ApiTags('Users')
@Controller('users')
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
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	@Get(['me', 'profile'])
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get current user profile' })
	@ApiResponse({
		status: 200,
		description: 'Profile retrieved successfully',
		type: UserResponseDto,
	})
	async getProfile(
		@CurrentUser('userId') userId: string,
	): Promise<UserResponseDto> {
		return this.usersService.getProfile(userId);
	}

	@Patch(['me', 'profile'])
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Update current user profile' })
	@ApiResponse({
		status: 200,
		description: 'Profile updated successfully',
		type: UserResponseDto,
	})
	async updateProfile(
		@CurrentUser('userId') userId: string,
		@Body() updateProfileDto: UpdateProfileDto,
	): Promise<UserResponseDto> {
		return this.usersService.updateProfile(userId, updateProfileDto);
	}

	@Post(['me/change-password', 'change-password'])
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Change current user password' })
	@ApiResponse({
		status: 200,
		description: 'Password changed successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Current password incorrect or validation error',
		type: ApiErrorResponse,
	})
	async changePassword(
		@CurrentUser('userId') userId: string,
		@Body() changePasswordDto: ChangePasswordDto,
	): Promise<MessageResponseDto> {
		return this.usersService.changePassword(userId, changePasswordDto);
	}

	@Patch('me/password')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Change current user password (PATCH alternative)',
	})
	@ApiResponse({
		status: 200,
		description: 'Password changed successfully',
		type: MessageResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Current password incorrect or validation error',
		type: ApiErrorResponse,
	})
	async changePasswordPatch(
		@CurrentUser('userId') userId: string,
		@Body() changePasswordDto: ChangePasswordDto,
	): Promise<MessageResponseDto> {
		return this.usersService.changePassword(userId, changePasswordDto);
	}

	@Delete(['me', 'profile'])
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Deactivate own customer account' })
	@ApiResponse({
		status: 200,
		description: 'Account deactivated successfully',
		type: UserResponseDto,
	})
	async deactivateOwnAccount(
		@CurrentUser('userId') userId: string,
	): Promise<UserResponseDto> {
		return this.usersService.deactivateOwnAccount(userId);
	}

	@Get(['me/dashboard', 'dashboard', 'me/summary'])
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get customer account dashboard summary' })
	@ApiResponse({
		status: 200,
		description: 'Customer account dashboard retrieved successfully',
		type: AccountDashboardDto,
	})
	async getDashboard(
		@CurrentUser('userId') userId: string,
	): Promise<AccountDashboardDto> {
		return this.usersService.getDashboard(userId);
	}

	@Get()
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Get all users (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'Users retrieved successfully',
	})
	async findAll(
		@Query() query: UsersQueryDto,
	): Promise<PaginatedResponseDto<UserResponseDto>> {
		return this.usersService.findAll(query);
	}

	@Get('login-attempts')
	@Roles(UserRole.ADMIN)
	@ApiOperation({
		summary: 'List authentication login attempts (Admin only)',
	})
	@ApiResponse({
		status: 200,
		description: 'Login attempts retrieved successfully',
	})
	async getLoginAttempts(
		@Query() query: LoginAttemptsQueryDto,
	): Promise<PaginatedResponseDto<LoginAttemptResponseDto>> {
		return this.usersService.getLoginAttempts(query);
	}

	@Get(':id')
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Get user profile by ID (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'User retrieved successfully',
		type: UserResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'User not found',
		type: ApiErrorResponse,
	})
	async findById(@Param('id') id: string): Promise<UserResponseDto> {
		return this.usersService.findById(id);
	}

	@Get(':id/addresses')
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Get saved addresses for a user (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'User addresses retrieved successfully',
		type: [AddressResponseDto],
	})
	@ApiResponse({
		status: 404,
		description: 'User not found',
		type: ApiErrorResponse,
	})
	async getUserAddresses(
		@Param('id') id: string,
	): Promise<AddressResponseDto[]> {
		return this.usersService.getUserAddresses(id);
	}

	@Get(':id/login-attempts')
	@Roles(UserRole.ADMIN)
	@ApiOperation({
		summary: 'List authentication login attempts for a user (Admin only)',
	})
	@ApiResponse({
		status: 200,
		description: 'User login attempts retrieved successfully',
	})
	async getUserLoginAttempts(
		@Param('id') id: string,
		@Query() query: LoginAttemptsQueryDto,
	): Promise<PaginatedResponseDto<LoginAttemptResponseDto>> {
		return this.usersService.getLoginAttempts(query, id);
	}

	@Patch(':id')
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Update user account (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'User updated successfully',
		type: UserResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'User not found',
		type: ApiErrorResponse,
	})
	async updateUser(
		@Param('id') id: string,
		@Body() updateUserDto: UpdateUserDto,
	): Promise<UserResponseDto> {
		return this.usersService.updateUser(id, updateUserDto);
	}

	@Delete(':id')
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Deactivate user account (Admin only)' })
	@ApiResponse({
		status: 200,
		description: 'User deactivated successfully',
		type: UserResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'User not found',
		type: ApiErrorResponse,
	})
	async deactivateUser(@Param('id') id: string): Promise<UserResponseDto> {
		return this.usersService.deactivateUser(id);
	}
}
