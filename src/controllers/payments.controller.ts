import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Param,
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
import { SkipThrottle } from '@nestjs/throttler';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ApiErrorResponse } from '../dto/api-error-response.dto';
import {
	InitiatePaymentDto,
	PaymentResponseDto,
	WompiWebhookPayloadDto,
} from '../dto/payments';
import { PaymentsService } from '../services/payments.service';

@ApiTags('Payments')
@Controller(API_ROUTES.PAYMENTS.BASE)
export class PaymentsController {
	constructor(private readonly paymentsService: PaymentsService) {}

	@Post(API_ROUTES.PAYMENTS.INITIATE)
	@UseGuards(JwtAuthGuard, RolesGuard)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Initiate a payment for an order',
		description:
			'Initializes payment processing using the selected order payment strategy (Wompi or Cash On Delivery).',
	})
	@ApiResponse({
		status: 201,
		description: 'Payment initiated successfully',
		type: PaymentResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Invalid input or order already paid/cancelled',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async initiatePayment(
		@CurrentUser('id') userId: string,
		@Body() dto: InitiatePaymentDto,
	): Promise<PaymentResponseDto> {
		return this.paymentsService.initiatePayment(userId, dto);
	}

	@Get('order/:orderId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Get all payments for a specific order',
	})
	@ApiParam({ name: 'orderId', description: 'Order ID' })
	@ApiResponse({
		status: 200,
		description: 'List of payments for the order',
		type: [PaymentResponseDto],
	})
	@ApiResponse({
		status: 404,
		description: 'Order not found',
		type: ApiErrorResponse,
	})
	async getPaymentsByOrderId(
		@Param('orderId') orderId: string,
		@CurrentUser('id') userId: string,
		@CurrentUser('role') role: UserRole,
	): Promise<PaymentResponseDto[]> {
		return this.paymentsService.getPaymentsByOrderId(orderId, userId, role);
	}

	@Get(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Get payment details by ID',
	})
	@ApiParam({ name: 'id', description: 'Payment ID' })
	@ApiResponse({
		status: 200,
		description: 'Payment details',
		type: PaymentResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Payment not found',
		type: ApiErrorResponse,
	})
	async getPaymentById(
		@Param('id') id: string,
		@CurrentUser('id') userId: string,
		@CurrentUser('role') role: UserRole,
	): Promise<PaymentResponseDto> {
		return this.paymentsService.getPaymentById(id, userId, role);
	}

	@Post(API_ROUTES.PAYMENTS.WEBHOOK_WOMPI)
	@SkipThrottle()
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Public webhook endpoint for Wompi payment events',
		description:
			'Receives transaction status notifications from Wompi, verifies signature authenticity, and updates payment/order statuses.',
	})
	@ApiResponse({
		status: 200,
		description: 'Webhook processed successfully',
	})
	@ApiResponse({
		status: 400,
		description: 'Invalid signature or bad request',
		type: ApiErrorResponse,
	})
	async processWompiWebhook(
		@Body() payload: WompiWebhookPayloadDto,
	): Promise<{ success: boolean; message: string }> {
		return this.paymentsService.processWompiWebhook(payload);
	}
}
