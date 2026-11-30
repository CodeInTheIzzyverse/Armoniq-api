import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { HateoasLinkDto, HateoasLinks, HttpMethod } from '../dto/hateoas.dto';
import { PaginationMeta } from '../dto/paginated-response.dto';

interface EnrichedResource {
	id?: string | number;
	_id?: string | number;
	slug?: string;
	status?: string;
	categoryId?: string;
	category?: unknown;
	productId?: string;
	product?: unknown;
	_links?: HateoasLinks;
	[key: string]: unknown;
}

interface EnrichedPaginatedResponse {
	data: unknown[];
	meta: PaginationMeta;
	_links?: HateoasLinks;
}

@Injectable()
export class HateoasService {
	private readonly defaultApiPrefix = '/api/v1';

	/**
	 * Convert unknown value safely to string.
	 */
	private toSafeString(val: unknown): string {
		if (typeof val === 'string') {
			return val;
		}
		if (typeof val === 'number') {
			return val.toString();
		}
		if (typeof val === 'boolean') {
			return val.toString();
		}
		return '';
	}

	/**
	 * Construct a single HATEOAS link.
	 */
	createLink(
		href: string,
		rel: string,
		method: HttpMethod = 'GET',
		title?: string,
	): HateoasLinkDto {
		const link: HateoasLinkDto = { href, rel, method };
		if (title) {
			link.title = title;
		}
		return link;
	}

	/**
	 * Build query string preserving parameters and overriding specific keys (like page).
	 */
	private buildQueryString(
		query: Record<string, unknown>,
		overrides: Record<string, unknown> = {},
	): string {
		const merged = { ...query, ...overrides };
		const parts: string[] = [];

		for (const [key, value] of Object.entries(merged)) {
			if (value !== undefined && value !== null && value !== '') {
				const strVal =
					typeof value === 'object'
						? JSON.stringify(value)
						: this.toSafeString(value);
				parts.push(
					`${encodeURIComponent(key)}=${encodeURIComponent(strVal)}`,
				);
			}
		}

		return parts.length > 0 ? `?${parts.join('&')}` : '';
	}

	/**
	 * Generate HATEOAS links for a paginated collection response.
	 */
	createPaginationLinks(
		basePath: string,
		query: Record<string, unknown>,
		meta: PaginationMeta,
	): HateoasLinks {
		const links: HateoasLinks = {
			self: this.createLink(
				`${basePath}${this.buildQueryString(query)}`,
				'self',
				'GET',
				'Current page',
			),
			first: this.createLink(
				`${basePath}${this.buildQueryString(query, { page: 1 })}`,
				'first',
				'GET',
				'First page',
			),
			last: this.createLink(
				`${basePath}${this.buildQueryString(query, {
					page: Math.max(1, meta.pages),
				})}`,
				'last',
				'GET',
				'Last page',
			),
		};

		if (meta.hasPreviousPage && meta.page > 1) {
			links.prev = this.createLink(
				`${basePath}${this.buildQueryString(query, {
					page: meta.page - 1,
				})}`,
				'prev',
				'GET',
				'Previous page',
			);
		}

		if (meta.hasNextPage && meta.page < meta.pages) {
			links.next = this.createLink(
				`${basePath}${this.buildQueryString(query, {
					page: meta.page + 1,
				})}`,
				'next',
				'GET',
				'Next page',
			);
		}

		return links;
	}

	/**
	 * Extract string id from an entity.
	 */
	private extractId(entity: EnrichedResource): string {
		if (entity.id !== undefined && entity.id !== null) {
			return this.toSafeString(entity.id);
		}
		if (entity._id !== undefined && entity._id !== null) {
			return this.toSafeString(entity._id);
		}
		return '';
	}

	/**
	 * Create links for a product resource.
	 */
	forProduct(
		product: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(product);
		const slug = product.slug ? this.toSafeString(product.slug) : id;
		const links: HateoasLinks = {};

		if (slug) {
			links.self = this.createLink(
				`${prefix}/products/${slug}`,
				'self',
				'GET',
				'View product',
			);
		} else if (id) {
			links.self = this.createLink(
				`${prefix}/products/${id}`,
				'self',
				'GET',
				'View product',
			);
		}

		if (id) {
			links.update = this.createLink(
				`${prefix}/products/${id}`,
				'update',
				'PUT',
				'Update product',
			);
			links.delete = this.createLink(
				`${prefix}/products/${id}`,
				'delete',
				'DELETE',
				'Delete product',
			);
			links.reviews = this.createLink(
				`${prefix}/reviews/product/${id}`,
				'reviews',
				'GET',
				'Product reviews',
			);
		}

		let categoryId = product.categoryId
			? this.toSafeString(product.categoryId)
			: '';
		if (
			!categoryId &&
			product.category &&
			typeof product.category === 'object'
		) {
			const catObj = product.category as EnrichedResource;
			categoryId = this.extractId(catObj);
		} else if (!categoryId && product.category) {
			categoryId = this.toSafeString(product.category);
		}

		if (categoryId) {
			links.category = this.createLink(
				`${prefix}/categories/${categoryId}`,
				'category',
				'GET',
				'Product category',
			);
		}

		return links;
	}

	/**
	 * Create links for a category resource.
	 */
	forCategory(
		category: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(category);
		const slug = category.slug ? this.toSafeString(category.slug) : id;
		const links: HateoasLinks = {};

		if (slug) {
			links.self = this.createLink(
				`${prefix}/categories/${slug}`,
				'self',
				'GET',
				'View category',
			);
		} else if (id) {
			links.self = this.createLink(
				`${prefix}/categories/${id}`,
				'self',
				'GET',
				'View category',
			);
		}

		if (id) {
			links.subcategories = this.createLink(
				`${prefix}/categories/${id}/subcategories`,
				'subcategories',
				'GET',
				'List subcategories',
			);
			links.products = this.createLink(
				`${prefix}/products?category=${id}`,
				'products',
				'GET',
				'Products in this category',
			);
			links.update = this.createLink(
				`${prefix}/categories/${id}`,
				'update',
				'PUT',
				'Update category',
			);
			links.delete = this.createLink(
				`${prefix}/categories/${id}`,
				'delete',
				'DELETE',
				'Delete category',
			);
		}

		return links;
	}

	/**
	 * Create links for an order resource.
	 */
	forOrder(
		order: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(order);
		const links: HateoasLinks = {};

		if (id) {
			links.self = this.createLink(
				`${prefix}/orders/${id}`,
				'self',
				'GET',
				'View order details',
			);
			links.status = this.createLink(
				`${prefix}/orders/${id}/status`,
				'status',
				'PATCH',
				'Update order status',
			);
			links.tracking = this.createLink(
				`${prefix}/orders/${id}/tracking`,
				'tracking',
				'PATCH',
				'Update tracking info',
			);

			const status = this.toSafeString(order.status).toLowerCase();
			if (status === 'pending' || status === 'confirmed') {
				links.cancel = this.createLink(
					`${prefix}/orders/${id}/cancel`,
					'cancel',
					'PATCH',
					'Cancel order',
				);
			}
		}

		return links;
	}

	/**
	 * Create links for a cart resource.
	 */
	forCart(prefix = this.defaultApiPrefix): HateoasLinks {
		return {
			self: this.createLink(
				`${prefix}/cart`,
				'self',
				'GET',
				'View active shopping cart',
			),
			addItem: this.createLink(
				`${prefix}/cart/items`,
				'addItem',
				'POST',
				'Add item to cart',
			),
			clear: this.createLink(
				`${prefix}/cart`,
				'clear',
				'DELETE',
				'Clear shopping cart',
			),
			validate: this.createLink(
				`${prefix}/cart/validate`,
				'validate',
				'POST',
				'Validate cart stock and prices',
			),
			checkout: this.createLink(
				`${prefix}/orders`,
				'checkout',
				'POST',
				'Create order from cart',
			),
		};
	}

	/**
	 * Create links for a review resource.
	 */
	forReview(
		review: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(review);
		const links: HateoasLinks = {};

		if (id) {
			links.self = this.createLink(
				`${prefix}/reviews/${id}`,
				'self',
				'GET',
				'View review',
			);
			links.update = this.createLink(
				`${prefix}/reviews/${id}`,
				'update',
				'PUT',
				'Edit review',
			);
			links.delete = this.createLink(
				`${prefix}/reviews/${id}`,
				'delete',
				'DELETE',
				'Delete review',
			);
		}

		let productId = review.productId
			? this.toSafeString(review.productId)
			: '';
		if (
			!productId &&
			review.product &&
			typeof review.product === 'object'
		) {
			const prodObj = review.product as EnrichedResource;
			productId = this.extractId(prodObj);
		} else if (!productId && review.product) {
			productId = this.toSafeString(review.product);
		}

		if (productId) {
			links.product = this.createLink(
				`${prefix}/products/${productId}`,
				'product',
				'GET',
				'Associated product',
			);
		}

		return links;
	}

	/**
	 * Create links for a favorite resource.
	 */
	forFavorite(
		fav: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		let productId = fav.productId ? this.toSafeString(fav.productId) : '';
		if (!productId && fav.product && typeof fav.product === 'object') {
			const prodObj = fav.product as EnrichedResource;
			productId = this.extractId(prodObj);
		} else if (!productId) {
			productId = this.extractId(fav);
		}

		const links: HateoasLinks = {
			self: this.createLink(
				`${prefix}/favorites`,
				'self',
				'GET',
				'List customer favorites',
			),
		};

		if (productId) {
			links.product = this.createLink(
				`${prefix}/products/${productId}`,
				'product',
				'GET',
				'View favorited product',
			);
			links.remove = this.createLink(
				`${prefix}/favorites/${productId}`,
				'remove',
				'DELETE',
				'Remove from favorites',
			);
		}

		return links;
	}

	/**
	 * Create links for a customer address resource.
	 */
	forAddress(
		address: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(address);
		const links: HateoasLinks = {
			all: this.createLink(
				`${prefix}/addresses`,
				'all',
				'GET',
				'List customer addresses',
			),
		};

		if (id) {
			links.self = this.createLink(
				`${prefix}/addresses/${id}`,
				'self',
				'GET',
				'View address details',
			);
			links.update = this.createLink(
				`${prefix}/addresses/${id}`,
				'update',
				'PUT',
				'Update address',
			);
			links.delete = this.createLink(
				`${prefix}/addresses/${id}`,
				'delete',
				'DELETE',
				'Delete address',
			);
			links.setDefault = this.createLink(
				`${prefix}/addresses/${id}/default`,
				'setDefault',
				'PATCH',
				'Set as default address',
			);
		}

		return links;
	}

	/**
	 * Create links for a blog post resource.
	 */
	forBlogPost(
		post: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(post);
		const slug = post.slug ? this.toSafeString(post.slug) : id;
		const links: HateoasLinks = {};

		if (slug) {
			links.self = this.createLink(
				`${prefix}/blog/posts/${slug}`,
				'self',
				'GET',
				'Read blog post',
			);
		} else if (id) {
			links.self = this.createLink(
				`${prefix}/blog/posts/${id}`,
				'self',
				'GET',
				'Read blog post',
			);
		}

		if (id) {
			links.update = this.createLink(
				`${prefix}/blog/posts/${id}`,
				'update',
				'PATCH',
				'Update blog post',
			);
			links.delete = this.createLink(
				`${prefix}/blog/posts/${id}`,
				'delete',
				'DELETE',
				'Delete blog post',
			);
		}

		return links;
	}

	/**
	 * Create links for a banner resource.
	 */
	forBanner(
		banner: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(banner);
		const links: HateoasLinks = {
			all: this.createLink(
				`${prefix}/banners`,
				'all',
				'GET',
				'List active banners',
			),
		};

		if (id) {
			links.self = this.createLink(
				`${prefix}/banners/${id}`,
				'self',
				'GET',
				'View banner',
			);
			links.update = this.createLink(
				`${prefix}/banners/${id}`,
				'update',
				'PUT',
				'Update banner',
			);
			links.delete = this.createLink(
				`${prefix}/banners/${id}`,
				'delete',
				'DELETE',
				'Delete banner',
			);
		}

		return links;
	}

	/**
	 * Create links for a slide resource.
	 */
	forSlide(
		slide: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(slide);
		const links: HateoasLinks = {
			all: this.createLink(
				`${prefix}/slides`,
				'all',
				'GET',
				'List active slides',
			),
		};

		if (id) {
			links.self = this.createLink(
				`${prefix}/slides/${id}`,
				'self',
				'GET',
				'View slide',
			);
			links.update = this.createLink(
				`${prefix}/slides/${id}`,
				'update',
				'PUT',
				'Update slide',
			);
			links.delete = this.createLink(
				`${prefix}/slides/${id}`,
				'delete',
				'DELETE',
				'Delete slide',
			);
		}

		return links;
	}

	/**
	 * Create links for store settings resource.
	 */
	forStoreSettings(prefix = this.defaultApiPrefix): HateoasLinks {
		return {
			self: this.createLink(
				`${prefix}/store-settings`,
				'self',
				'GET',
				'View store settings',
			),
			update: this.createLink(
				`${prefix}/store-settings`,
				'update',
				'PUT',
				'Update store settings',
			),
		};
	}

	/**
	 * Create links for a user resource.
	 */
	forUser(
		user: EnrichedResource,
		prefix = this.defaultApiPrefix,
	): HateoasLinks {
		const id = this.extractId(user);
		const links: HateoasLinks = {
			profile: this.createLink(
				`${prefix}/users/profile`,
				'profile',
				'GET',
				'View current user profile',
			),
			myOrders: this.createLink(
				`${prefix}/orders/my-orders`,
				'myOrders',
				'GET',
				'View customer orders',
			),
			addresses: this.createLink(
				`${prefix}/addresses`,
				'addresses',
				'GET',
				'View customer addresses',
			),
			cart: this.createLink(
				`${prefix}/cart`,
				'cart',
				'GET',
				'View customer cart',
			),
			favorites: this.createLink(
				`${prefix}/favorites`,
				'favorites',
				'GET',
				'View customer favorites',
			),
		};

		if (id) {
			links.self = this.createLink(
				`${prefix}/users/${id}`,
				'self',
				'GET',
				'View user details',
			);
			links.update = this.createLink(
				`${prefix}/users/${id}`,
				'update',
				'PUT',
				'Update user',
			);
			links.delete = this.createLink(
				`${prefix}/users/${id}`,
				'delete',
				'DELETE',
				'Delete user',
			);
		}

		return links;
	}

	/**
	 * Enrich an individual resource item with HATEOAS links based on domain context.
	 */
	enrichItem(
		item: unknown,
		basePath: string,
		prefix = this.defaultApiPrefix,
	): unknown {
		if (!item || typeof item !== 'object' || Array.isArray(item)) {
			return item;
		}

		const record = item as EnrichedResource;
		let links: HateoasLinks = {};

		const normalizedPath = basePath.toLowerCase();

		if (normalizedPath.includes('/products')) {
			links = this.forProduct(record, prefix);
		} else if (normalizedPath.includes('/categories')) {
			links = this.forCategory(record, prefix);
		} else if (normalizedPath.includes('/orders')) {
			links = this.forOrder(record, prefix);
		} else if (normalizedPath.includes('/cart')) {
			links = this.forCart(prefix);
		} else if (normalizedPath.includes('/reviews')) {
			links = this.forReview(record, prefix);
		} else if (normalizedPath.includes('/favorites')) {
			links = this.forFavorite(record, prefix);
		} else if (normalizedPath.includes('/addresses')) {
			links = this.forAddress(record, prefix);
		} else if (normalizedPath.includes('/blog')) {
			links = this.forBlogPost(record, prefix);
		} else if (normalizedPath.includes('/banners')) {
			links = this.forBanner(record, prefix);
		} else if (normalizedPath.includes('/slides')) {
			links = this.forSlide(record, prefix);
		} else if (normalizedPath.includes('/store-settings')) {
			links = this.forStoreSettings(prefix);
		} else if (normalizedPath.includes('/users')) {
			links = this.forUser(record, prefix);
		} else if (record.id || record._id) {
			const id = this.extractId(record);
			links = {
				self: this.createLink(`${basePath}/${id}`, 'self', 'GET'),
			};
		}

		if (Object.keys(links).length > 0) {
			return {
				...record,
				_links: {
					...(record._links || {}),
					...links,
				},
			};
		}

		return record;
	}

	/**
	 * Automatically enrich any outgoing response payload with HATEOAS links.
	 */
	enrichResponse(data: unknown, request: Request): unknown {
		if (data === null || data === undefined) {
			return data;
		}

		// Skip primitives, buffers, streams
		if (typeof data !== 'object') {
			return data;
		}

		const fullUrl = request.originalUrl || request.url || '';
		const [rawPath] = fullUrl.split('?');
		const basePath = rawPath.replace(/\/+$/, '');
		const query = (request.query || {}) as Record<string, unknown>;

		// 1. Paginated collection response: { data: [...], meta: { page, limit, total, pages, ... } }
		if (
			typeof data === 'object' &&
			'data' in data &&
			Array.isArray((data as Record<string, unknown>).data) &&
			'meta' in data &&
			typeof (data as Record<string, unknown>).meta === 'object'
		) {
			const paginated = data as EnrichedPaginatedResponse;

			const paginationLinks = this.createPaginationLinks(
				basePath,
				query,
				paginated.meta,
			);

			const enrichedItems = paginated.data.map((item) =>
				this.enrichItem(item, basePath),
			);

			return {
				...paginated,
				data: enrichedItems,
				_links: {
					...(paginated._links || {}),
					...paginationLinks,
				},
			};
		}

		// 2. Direct array response (e.g. findFeatured, listAll)
		if (Array.isArray(data)) {
			return data.map((item) => this.enrichItem(item, basePath));
		}

		// 3. Single resource or mutation response
		return this.enrichItem(data, basePath);
	}
}
