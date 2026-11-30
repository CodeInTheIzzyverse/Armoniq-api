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
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { CartService } from '../services/cart.service';
import {
	AddToCartDto,
	CartResponseDto,
	CartValidationResponseDto,
	UpdateCartItemDto,
} from '../dto/cart';
import { ApiErrorResponse } from '../dto/api-error-response.dto';

@ApiTags('Cart')
@Controller(API_ROUTES.CART.BASE)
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
export class CartController {
	constructor(private readonly cartService: CartService) {}

	@Get()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get current user shopping cart' })
	@ApiResponse({
		status: 200,
		description: 'Shopping cart retrieved successfully',
		type: CartResponseDto,
	})
	async getCart(
		@CurrentUser('userId') userId: string,
	): Promise<CartResponseDto> {
		return this.cartService.getCart(userId);
	}

	@Post('items')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Add an item to the shopping cart' })
	@ApiResponse({
		status: 200,
		description: 'Item added to cart successfully',
		type: CartResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Insufficient stock or invalid product',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async addItem(
		@CurrentUser('userId') userId: string,
		@Body() dto: AddToCartDto,
	): Promise<CartResponseDto> {
		return this.cartService.addToCart(userId, dto);
	}

	@Patch('items/:productId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Update item quantity in shopping cart' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Item quantity updated successfully',
		type: CartResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Requested quantity exceeds stock',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Product or cart item not found',
		type: ApiErrorResponse,
	})
	async updateItem(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
		@Body() dto: UpdateCartItemDto,
	): Promise<CartResponseDto> {
		return this.cartService.updateItemQuantity(userId, productId, dto);
	}

	@Delete('items/:productId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Remove an item from shopping cart' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Item removed from cart successfully',
		type: CartResponseDto,
	})
	async removeItem(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
	): Promise<CartResponseDto> {
		return this.cartService.removeItem(userId, productId);
	}

	@Delete()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Clear all items from shopping cart' })
	@ApiResponse({
		status: 200,
		description: 'Cart cleared successfully',
		type: CartResponseDto,
	})
	async clearCart(
		@CurrentUser('userId') userId: string,
	): Promise<CartResponseDto> {
		return this.cartService.clearCart(userId);
	}

	@Get('validate')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({
		summary: 'Validate cart against current inventory and pricing',
	})
	@ApiResponse({
		status: 200,
		description: 'Cart validation report',
		type: CartValidationResponseDto,
	})
	async validateCart(
		@CurrentUser('userId') userId: string,
	): Promise<CartValidationResponseDto> {
		return this.cartService.validateCart(userId);
	}
}
