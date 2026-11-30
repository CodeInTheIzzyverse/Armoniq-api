import { describe, it, expect, beforeEach } from 'vitest';
import { HateoasService } from '../../../src/services/hateoas.service';
import { PaginationMeta } from '../../../src/dto/paginated-response.dto';
import { HateoasLinks } from '../../../src/dto/hateoas.dto';
import { Request } from 'express';

interface TestEnrichedItem {
	id?: string;
	title?: string;
	_links?: HateoasLinks;
	[key: string]: unknown;
}

interface TestPaginatedResponse {
	data: TestEnrichedItem[];
	meta: PaginationMeta;
	_links?: HateoasLinks;
}

describe('HateoasService', () => {
	let service: HateoasService;

	beforeEach(() => {
		service = new HateoasService();
	});

	it('should create a valid HATEOAS link', () => {
		const link = service.createLink(
			'/api/v1/products/123',
			'self',
			'GET',
			'View product',
		);
		expect(link).toEqual({
			href: '/api/v1/products/123',
			rel: 'self',
			method: 'GET',
			title: 'View product',
		});
	});

	describe('createPaginationLinks', () => {
		const meta: PaginationMeta = {
			page: 2,
			limit: 10,
			total: 50,
			pages: 5,
			hasNextPage: true,
			hasPreviousPage: true,
		};

		it('should generate first, prev, self, next, last pagination links', () => {
			const links = service.createPaginationLinks(
				'/api/v1/products',
				{ page: 2, limit: 10, category: 'guitars' },
				meta,
			);

			expect(links.self.href).toBe(
				'/api/v1/products?page=2&limit=10&category=guitars',
			);
			expect(links.first.href).toBe(
				'/api/v1/products?page=1&limit=10&category=guitars',
			);
			expect(links.prev?.href).toBe(
				'/api/v1/products?page=1&limit=10&category=guitars',
			);
			expect(links.next?.href).toBe(
				'/api/v1/products?page=3&limit=10&category=guitars',
			);
			expect(links.last.href).toBe(
				'/api/v1/products?page=5&limit=10&category=guitars',
			);
		});

		it('should omit prev on the first page', () => {
			const firstPageMeta: PaginationMeta = {
				...meta,
				page: 1,
				hasPreviousPage: false,
			};
			const links = service.createPaginationLinks(
				'/api/v1/products',
				{ page: 1 },
				firstPageMeta,
			);
			expect(links.prev).toBeUndefined();
			expect(links.next).toBeDefined();
		});

		it('should omit next on the last page', () => {
			const lastPageMeta: PaginationMeta = {
				...meta,
				page: 5,
				hasNextPage: false,
			};
			const links = service.createPaginationLinks(
				'/api/v1/products',
				{ page: 5 },
				lastPageMeta,
			);
			expect(links.next).toBeUndefined();
			expect(links.prev).toBeDefined();
		});
	});

	describe('resource link generators', () => {
		it('generates links for product with category as object and string', () => {
			const productWithCatObj = {
				_id: 'prod-1',
				slug: 'fender-stratocaster',
				category: { _id: 'cat-obj-1' },
			};
			const links1 = service.forProduct(productWithCatObj);
			expect(links1.category?.href).toBe('/api/v1/categories/cat-obj-1');

			const productWithCatStr = {
				id: 'prod-2',
				category: 'cat-str-2',
			};
			const links2 = service.forProduct(productWithCatStr);
			expect(links2.self.href).toBe('/api/v1/products/prod-2');
			expect(links2.category?.href).toBe('/api/v1/categories/cat-str-2');
		});

		it('generates links for category with subcategories and products', () => {
			const cat = { id: 'cat-1', slug: 'guitars' };
			const links = service.forCategory(cat);
			expect(links.self.href).toBe('/api/v1/categories/guitars');
			expect(links.subcategories?.href).toBe(
				'/api/v1/categories/cat-1/subcategories',
			);
			expect(links.products?.href).toBe(
				'/api/v1/products?category=cat-1',
			);

			const catNoSlug = { _id: 'cat-2' };
			const links2 = service.forCategory(catNoSlug);
			expect(links2.self.href).toBe('/api/v1/categories/cat-2');
		});

		it('generates links for order including cancel when status is pending or confirmed', () => {
			const orderPending = { id: 'order-1', status: 'pending' };
			const links = service.forOrder(orderPending);
			expect(links.self.href).toBe('/api/v1/orders/order-1');
			expect(links.cancel?.href).toBe('/api/v1/orders/order-1/cancel');
			expect(links.status?.href).toBe('/api/v1/orders/order-1/status');
			expect(links.tracking?.href).toBe(
				'/api/v1/orders/order-1/tracking',
			);

			const orderConfirmed = { id: 'order-2', status: 'confirmed' };
			expect(service.forOrder(orderConfirmed).cancel?.href).toBe(
				'/api/v1/orders/order-2/cancel',
			);

			const orderDelivered = { id: 'order-3', status: 'delivered' };
			expect(service.forOrder(orderDelivered).cancel).toBeUndefined();
		});

		it('generates links for cart actions', () => {
			const links = service.forCart();
			expect(links.self.href).toBe('/api/v1/cart');
			expect(links.addItem?.href).toBe('/api/v1/cart/items');
			expect(links.clear?.href).toBe('/api/v1/cart');
			expect(links.validate?.href).toBe('/api/v1/cart/validate');
			expect(links.checkout?.href).toBe('/api/v1/orders');
		});

		it('generates links for review with product as object or string', () => {
			const reviewWithObj = {
				id: 'rev-1',
				product: { id: 'prod-obj-1' },
			};
			const links1 = service.forReview(reviewWithObj);
			expect(links1.product?.href).toBe('/api/v1/products/prod-obj-1');

			const reviewWithStr = { id: 'rev-2', product: 'prod-str-2' };
			const links2 = service.forReview(reviewWithStr);
			expect(links2.product?.href).toBe('/api/v1/products/prod-str-2');
		});

		it('generates links for favorite with product as object, string or id', () => {
			const favWithObj = { product: { _id: 'prod-fav-1' } };
			const links1 = service.forFavorite(favWithObj);
			expect(links1.product?.href).toBe('/api/v1/products/prod-fav-1');
			expect(links1.remove?.href).toBe('/api/v1/favorites/prod-fav-1');

			const favWithId = { id: 'prod-fav-2' };
			const links2 = service.forFavorite(favWithId);
			expect(links2.product?.href).toBe('/api/v1/products/prod-fav-2');
		});

		it('generates links for customer address', () => {
			const addr = { id: 'addr-1' };
			const links = service.forAddress(addr);
			expect(links.self.href).toBe('/api/v1/addresses/addr-1');
			expect(links.setDefault?.href).toBe(
				'/api/v1/addresses/addr-1/default',
			);
		});

		it('generates links for blog post with and without slug', () => {
			const post = { id: 'post-1', slug: 'how-to-tune' };
			const links = service.forBlogPost(post);
			expect(links.self.href).toBe('/api/v1/blog/posts/how-to-tune');

			const postNoSlug = { _id: 'post-2' };
			const links2 = service.forBlogPost(postNoSlug);
			expect(links2.self.href).toBe('/api/v1/blog/posts/post-2');
		});

		it('generates links for banners and slides', () => {
			const banner = { id: 'ban-1' };
			const bLinks = service.forBanner(banner);
			expect(bLinks.self.href).toBe('/api/v1/banners/ban-1');
			expect(bLinks.all?.href).toBe('/api/v1/banners');

			const slide = { id: 'sli-1' };
			const sLinks = service.forSlide(slide);
			expect(sLinks.self.href).toBe('/api/v1/slides/sli-1');
			expect(sLinks.all?.href).toBe('/api/v1/slides');
		});

		it('generates links for store settings', () => {
			const links = service.forStoreSettings();
			expect(links.self.href).toBe('/api/v1/store-settings');
			expect(links.update?.href).toBe('/api/v1/store-settings');
		});

		it('generates links for user', () => {
			const user = { id: 'user-1' };
			const links = service.forUser(user);
			expect(links.self.href).toBe('/api/v1/users/user-1');
			expect(links.myOrders?.href).toBe('/api/v1/orders/my-orders');
			expect(links.addresses?.href).toBe('/api/v1/addresses');
		});
	});

	describe('enrichResponse', () => {
		const mockRequest = (
			url: string,
			query: Record<string, unknown> = {},
		) =>
			({
				originalUrl: url,
				url,
				query,
			}) as unknown as Request;

		it('returns null/undefined or primitive data as is', () => {
			const req = mockRequest('/api/v1/products');
			expect(service.enrichResponse(null, req)).toBeNull();
			expect(service.enrichResponse(undefined, req)).toBeUndefined();
			expect(service.enrichResponse('string', req)).toBe('string');
			expect(service.enrichResponse(42, req)).toBe(42);
		});

		it('enriches domain resources based on URL path', () => {
			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/categories'),
					) as TestEnrichedItem
				)._links?.subcategories,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/orders'),
					) as TestEnrichedItem
				)._links?.status,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{},
						mockRequest('/api/v1/cart'),
					) as TestEnrichedItem
				)._links?.checkout,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/reviews'),
					) as TestEnrichedItem
				)._links?.self,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ productId: '1' },
						mockRequest('/api/v1/favorites'),
					) as TestEnrichedItem
				)._links?.remove,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/addresses'),
					) as TestEnrichedItem
				)._links?.setDefault,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/blog/posts'),
					) as TestEnrichedItem
				)._links?.self,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/slides'),
					) as TestEnrichedItem
				)._links?.all,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{},
						mockRequest('/api/v1/store-settings'),
					) as TestEnrichedItem
				)._links?.update,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: '1' },
						mockRequest('/api/v1/users'),
					) as TestEnrichedItem
				)._links?.myOrders,
			).toBeDefined();

			expect(
				(
					service.enrichResponse(
						{ id: 'generic-1' },
						mockRequest('/api/v1/custom-resource'),
					) as TestEnrichedItem
				)._links?.self,
			).toBeDefined();
		});

		it('enriches an array of items with _links', () => {
			const req = mockRequest('/api/v1/banners');
			const banners = [{ id: 'b1', title: 'Summer Sale' }];
			const enriched = service.enrichResponse(
				banners,
				req,
			) as TestEnrichedItem[];
			expect(enriched[0]._links).toBeDefined();
			expect(enriched[0]._links?.self.href).toBe('/api/v1/banners/b1');
		});

		it('enriches a paginated collection response with collection _links and item _links', () => {
			const req = mockRequest('/api/v1/products', {
				page: '1',
				limit: '10',
			});
			const paginated = {
				data: [{ id: 'p1', slug: 'guitar-1', name: 'Guitar 1' }],
				meta: {
					page: 1,
					limit: 10,
					total: 1,
					pages: 1,
					hasNextPage: false,
					hasPreviousPage: false,
				},
			};

			const enriched = service.enrichResponse(
				paginated,
				req,
			) as TestPaginatedResponse;
			expect(enriched._links).toBeDefined();
			expect(enriched._links?.self.href).toContain(
				'/api/v1/products?page=1&limit=10',
			);
			expect(enriched._links?.first.href).toContain(
				'/api/v1/products?page=1&limit=10',
			);
			expect(enriched.data[0]._links).toBeDefined();
			expect(enriched.data[0]._links?.self.href).toBe(
				'/api/v1/products/guitar-1',
			);
		});
	});
});
