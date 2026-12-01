import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';
import { UserRepository } from '../../src/repositories/user.repository';
import { CategoriesService } from '../../src/services/categories.service';
import { ProductsService } from '../../src/services/products.service';
import { UserRole } from '../../src/enums/user-role.enum';
import { OrderStatus, PaymentMethod } from '../../src/enums';

describe('Order & Cart Lifecycle (e2e)', () => {
	let app: INestApplication;
	let userRepo: UserRepository;
	let categoriesService: CategoriesService;
	let productsService: ProductsService;
	let adminToken: string;
	let clientToken: string;
	let testProductId: string;

	beforeAll(async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		app = await TestAppHelper.create(mongoUri);
		userRepo = app.get(UserRepository);
		categoriesService = app.get(CategoriesService);
		productsService = app.get(ProductsService);
	});

	afterAll(async () => {
		if (app) {
			await app.close();
		}
		await MongoMemoryTestHelper.stop();
	});

	beforeEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();

		// Seed category & product
		const category = await categoriesService.create({
			name: 'Baterías y Percusión',
			description: 'Baterías acústicas, electrónicas y accesorios',
		});

		const product = await productsService.create({
			name: 'Yamaha Stage Custom Drum Kit',
			description: 'Batería de abedul de 5 piezas',
			price: 899.99,
			stock: 5,
			categoryId: category.id,
		});
		testProductId = product.id;

		// Create Admin User
		const admin = await userRepo.create({
			firstName: 'Admin',
			lastName: 'User',
			email: 'admin.orders@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
			role: UserRole.ADMIN,
			isEmailVerified: true,
			isActive: true,
		});
		adminToken = await TestAppHelper.generateToken(app, admin.id);

		// Create Client User
		const client = await userRepo.create({
			firstName: 'Juan',
			lastName: 'Baterista',
			email: 'juan.drummer@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});
		clientToken = await TestAppHelper.generateToken(app, client.id);
	});

	it('should add product to cart, checkout with COD, retrieve order, and update tracking', async () => {
		// 1. Add item to cart
		const addRes = await request(app.getHttpServer())
			.post('/api/v1/cart/items')
			.set('Authorization', `Bearer ${clientToken}`)
			.send({
				productId: testProductId,
				quantity: 2,
			})
			.expect(200);

		expect(addRes.body.items.length).toBe(1);
		expect(addRes.body.totalItems).toBe(2);

		// 2. View cart
		const cartRes = await request(app.getHttpServer())
			.get('/api/v1/cart')
			.set('Authorization', `Bearer ${clientToken}`)
			.expect(200);

		expect(cartRes.body.items[0].productId).toBe(testProductId);

		// 3. Checkout / Create Order
		const orderRes = await request(app.getHttpServer())
			.post('/api/v1/orders')
			.set('Authorization', `Bearer ${clientToken}`)
			.send({
				paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				shippingAddress: {
					name: 'Estudio de Grabación',
					address: 'Calle 100 # 15-20',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
					postalCode: '110111',
				},
				notes: 'Dejar en recepción por favor',
			})
			.expect(201);

		expect(orderRes.body).toHaveProperty('id');
		expect(orderRes.body.status).toBe(OrderStatus.PENDING);
		expect(orderRes.body.paymentMethod).toBe(
			PaymentMethod.CASH_ON_DELIVERY,
		);
		const orderId = orderRes.body.id;

		// 4. Client views their order history (GET /api/v1/orders/me)
		const historyRes = await request(app.getHttpServer())
			.get('/api/v1/orders/me')
			.set('Authorization', `Bearer ${clientToken}`)
			.expect(200);

		expect(
			historyRes.body.data.some((o: { id: string }) => o.id === orderId),
		).toBe(true);

		// 5. Admin updates status to CONFIRMED
		const statusRes = await request(app.getHttpServer())
			.patch(`/api/v1/orders/${orderId}/status`)
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				status: OrderStatus.CONFIRMED,
				notes: 'Order confirmed by store manager',
			})
			.expect(200);

		expect(statusRes.body.status).toBe(OrderStatus.CONFIRMED);

		// 6. Admin assigns tracking number
		const trackingRes = await request(app.getHttpServer())
			.patch(`/api/v1/orders/${orderId}/tracking`)
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				trackingNumber: 'SERVI-2026-98765',
				shippingCarrier: 'Servientrega',
			})
			.expect(200);

		expect(trackingRes.body.trackingNumber).toBe('SERVI-2026-98765');
		expect(trackingRes.body.shippingCarrier).toBe('Servientrega');
		expect(trackingRes.body.status).toBe(OrderStatus.SHIPPED);
	});
});
