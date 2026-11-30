import {
	Body,
	Controller,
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
import { OrdersService } from '../services/orders.service';
import {
	CancelOrderDto,
	CreateOrderDto,
	OrderResponseDto,
	OrdersQueryDto,
	UpdateOrderStatusDto,
	UpdateOrderTrackingDto,
} from '../dto/orders';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ApiErrorResponse } from '../dto/api-error-response.dto';

@ApiTags('Orders')
@Controller(API_ROUTES.ORDERS.BASE)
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
export class OrdersController {
	constructor(private readonly ordersService: OrdersService) {}

	@Post()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create a new order from current shopping cart' })
	@ApiResponse({
		status: 201,
		description: 'Order created successfully',
		type: OrderResponseDto,
	})
	@ApiResponse({
		status: 400,
		description:
			'Cart validation failed, empty cart, or insufficient stock',
		type: ApiErrorResponse,
	})
	async createOrder(
		@CurrentUser('userId') userId: string,
		@Body() dto: CreateOrderDto,
	): Promise<OrderResponseDto> {
		return this.ordersService.createOrder(userId, dto);
	}

	@Get('me')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get current customer order history' })
	@ApiResponse({
		status: 200,
		description: 'Customer order history retrieved successfully',
		type: PaginatedResponseDto<OrderResponseDto>,
	})
	async getMyOrders(
		@CurrentUser('userId') userId: string,
		@Query() query: OrdersQueryDto,
	): Promise<PaginatedResponseDto<OrderResponseDto>> {
		return this.ordersService.getCustomerOrders(userId, query);
	}

	@Get('admin')
	@Roles(UserRole.ADMIN)
	@ApiOperation({ summary: 'Get administrative orders list with filters' })
	@ApiResponse({
		status: 200,
		description: 'Orders retrieved successfully',
		type: PaginatedResponseDto<OrderResponseDto>,
	})
	async getAdminOrders(
		@Query() query: OrdersQueryDto,
	): Promise<PaginatedResponseDto<OrderResponseDto>> {
		return this.ordersService.getAdminOrders(query);
	}

	@Get(':id')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get order details by ID' })
	@ApiParam({ name: 'id', description: 'Order ID' })
	@ApiResponse({
		status: 200,
		description: 'Order details retrieved successfully',
		type: OrderResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async getOrderById(
		@Param('id') id: string,
		@CurrentUser('userId') userId: string,
		@CurrentUser('role') role: UserRole,
	): Promise<OrderResponseDto> {
		return this.ordersService.getOrderById(id, userId, role);
	}

	@Patch(':id/cancel')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Cancel order and restore product stock' })
	@ApiParam({ name: 'id', description: 'Order ID' })
	@ApiResponse({
		status: 200,
		description: 'Order cancelled successfully',
		type: OrderResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Order is not in a cancellable state',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async cancelOrder(
		@Param('id') id: string,
		@CurrentUser('userId') userId: string,
		@CurrentUser('role') role: UserRole,
		@Body() dto: CancelOrderDto,
	): Promise<OrderResponseDto> {
		return this.ordersService.cancelOrder(id, userId, dto, role);
	}

	@Patch(':id/status')
	@Roles(UserRole.ADMIN)
	@ApiOperation({
		summary: 'Update order status lifecycle transition (Admin only)',
	})
	@ApiParam({ name: 'id', description: 'Order ID' })
	@ApiResponse({
		status: 200,
		description: 'Order status updated successfully',
		type: OrderResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Invalid status transition',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async updateStatus(
		@Param('id') id: string,
		@Body() dto: UpdateOrderStatusDto,
	): Promise<OrderResponseDto> {
		return this.ordersService.updateStatus(id, dto);
	}

	@Patch(':id/tracking')
	@Roles(UserRole.ADMIN)
	@ApiOperation({
		summary: 'Update order tracking number and carrier (Admin only)',
	})
	@ApiParam({ name: 'id', description: 'Order ID' })
	@ApiResponse({
		status: 200,
		description: 'Order tracking updated successfully',
		type: OrderResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async updateTracking(
		@Param('id') id: string,
		@Body() dto: UpdateOrderTrackingDto,
	): Promise<OrderResponseDto> {
		return this.ordersService.updateTracking(id, dto);
	}
}
