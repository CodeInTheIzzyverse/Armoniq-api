import mongoose from 'mongoose';
import {
	OrderStatus,
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatus,
	PaymentStatusType,
	UserRole,
} from '../../enums';
import { hashPassword } from '../../utils/password';
import { slugify } from '../../utils/slug';
import {
	Address,
	AddressSchema,
	Banner,
	BannerSchema,
	BlogPost,
	BlogPostSchema,
	Cart,
	CartSchema,
	Category,
	CategorySchema,
	Favorite,
	FavoriteSchema,
	Order,
	OrderSchema,
	Payment,
	PaymentSchema,
	Product,
	ProductDocument,
	ProductSchema,
	Review,
	ReviewSchema,
	Slide,
	SlideSchema,
	StoreSettings,
	StoreSettingsSchema,
	Subcategory,
	SubcategorySchema,
	User,
	UserSchema,
} from '../schemas';
import {
	SEED_BANNERS,
	SEED_BLOG_POSTS,
	SEED_CATEGORIES,
	SEED_PRODUCTS,
	SEED_SLIDES,
	SEED_STORE_SETTINGS,
	SeedProduct,
} from './seed.data';

try {
	if (typeof process.loadEnvFile === 'function') {
		process.loadEnvFile();
	}
} catch {
	// .env file might not exist in some environments or already be loaded
}

const CategoryModel = mongoose.model(Category.name, CategorySchema);
const SubcategoryModel = mongoose.model(Subcategory.name, SubcategorySchema);
const ProductModel = mongoose.model(Product.name, ProductSchema);
const StoreSettingsModel = mongoose.model(
	StoreSettings.name,
	StoreSettingsSchema,
);
const BannerModel = mongoose.model(Banner.name, BannerSchema);
const SlideModel = mongoose.model(Slide.name, SlideSchema);
const BlogPostModel = mongoose.model(BlogPost.name, BlogPostSchema);
const UserModel = mongoose.model(User.name, UserSchema);
const AddressModel = mongoose.model(Address.name, AddressSchema);
const ReviewModel = mongoose.model(Review.name, ReviewSchema);
const FavoriteModel = mongoose.model(Favorite.name, FavoriteSchema);
const CartModel = mongoose.model(Cart.name, CartSchema);
const OrderModel = mongoose.model(Order.name, OrderSchema);
const PaymentModel = mongoose.model(Payment.name, PaymentSchema);

function getProductImages(prodData: SeedProduct, slug: string) {
	const sub = prodData.subcategoryName;
	let mainUrl =
		'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=800&q=80';
	let secondUrl =
		'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&h=800&q=80';

	if (sub === 'Electric Guitars') {
		mainUrl =
			'https://images.unsplash.com/photo-1550291652-6ea9114a47b1?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1564186763535-ebb21ef5277f?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Acoustic Guitars' || sub === 'Classical Guitars') {
		mainUrl =
			'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Electric Basses' || sub === 'Acoustic Basses') {
		mainUrl =
			'https://images.unsplash.com/photo-1541689592655-f5f52825a3b8?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1445743432342-eac500ce72b7?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Acoustic & Digital Pianos') {
		mainUrl =
			'https://images.unsplash.com/photo-1520523839898-50712825e3a7?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1552422535-c45813c61732?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Synthesizers') {
		mainUrl =
			'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1514119412350-e174d90d280e?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'MIDI Keyboards' || sub === 'Workstations & Arrangers') {
		mainUrl =
			'https://images.unsplash.com/photo-1514119412350-e174d90d280e?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Acoustic Drum Kits' || sub === 'Electronic Drum Kits') {
		mainUrl =
			'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1543443436-125c0a2a3946?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (
		sub === 'Guitar Amplifiers' ||
		sub === 'Bass Amplifiers' ||
		sub === 'Effects Pedals'
	) {
		mainUrl =
			'https://images.unsplash.com/photo-1558098329-a11cff621064?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1525201548942-d8732f6617a0?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Audio Interfaces' || sub === 'Studio Monitors') {
		mainUrl =
			'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Microphones') {
		mainUrl =
			'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1583244532610-2a234e7c3eca?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (sub === 'Violins' || sub === 'Cellos') {
		mainUrl =
			'https://images.unsplash.com/photo-1612225330812-01a9c6b355ec?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=800&q=80';
	} else if (
		sub === 'Saxophones' ||
		sub === 'Clarinets' ||
		sub === 'Flutes & Recorders' ||
		sub === 'Oboes' ||
		sub === 'French Horns'
	) {
		mainUrl =
			'https://images.unsplash.com/photo-1525994886773-080587e161c2?auto=format&fit=crop&w=800&h=800&q=80';
		secondUrl =
			'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=800&h=800&q=80';
	}

	return [
		{
			url: mainUrl,
			publicId: `armoniq/products/${slug}-front`,
			alt: `${prodData.name} - Front View`,
			order: 1,
			width: 800,
			height: 800,
			format: 'jpg',
		},
		{
			url: secondUrl,
			publicId: `armoniq/products/${slug}-detail`,
			alt: `${prodData.name} - Detail Angle`,
			order: 2,
			width: 800,
			height: 800,
			format: 'jpg',
		},
	];
}

export async function runSeed(): Promise<void> {
	const mongoUri = process.env.MONGODB_URI;
	if (!mongoUri) {
		throw new Error('MONGODB_URI environment variable is not defined.');
	}

	console.log('Connecting to MongoDB...');
	await mongoose.connect(mongoUri);
	console.log('Connected to MongoDB.');

	try {
		console.log('Clearing existing collections...');
		await Promise.all([
			ProductModel.deleteMany({}),
			SubcategoryModel.deleteMany({}),
			CategoryModel.deleteMany({}),
			StoreSettingsModel.deleteMany({}),
			BannerModel.deleteMany({}),
			SlideModel.deleteMany({}),
			BlogPostModel.deleteMany({}),
			AddressModel.deleteMany({}),
			ReviewModel.deleteMany({}),
			FavoriteModel.deleteMany({}),
			CartModel.deleteMany({}),
			OrderModel.deleteMany({}),
			PaymentModel.deleteMany({}),
		]);
		console.log(
			'Catalog, content, commerce, and settings collections cleared.',
		);

		// 1. Seed Users
		console.log('Seeding administrative and client users...');
		const defaultPasswordHash = await hashPassword('Armoniq2026!');

		// Upsert Admin User
		let adminUser = await UserModel.findOne({ email: 'admin@armoniq.com' });
		if (!adminUser) {
			adminUser = await UserModel.create({
				email: 'admin@armoniq.com',
				firstName: 'Admin',
				lastName: 'Armoniq',
				passwordHash: defaultPasswordHash,
				role: UserRole.ADMIN,
				isEmailVerified: true,
				isActive: true,
			});
		}

		// Upsert Client 1 (Carlos)
		let carlosUser = await UserModel.findOne({
			email: 'carlos.musico@armoniq.com',
		});
		if (!carlosUser) {
			carlosUser = await UserModel.create({
				email: 'carlos.musico@armoniq.com',
				firstName: 'Carlos',
				lastName: 'Rodríguez',
				passwordHash: defaultPasswordHash,
				role: UserRole.CLIENT,
				phone: '+57 310 123 4567',
				isEmailVerified: true,
				isActive: true,
			});
		}

		// Upsert Client 2 (Laura)
		let lauraUser = await UserModel.findOne({
			email: 'laura.productora@armoniq.com',
		});
		if (!lauraUser) {
			lauraUser = await UserModel.create({
				email: 'laura.productora@armoniq.com',
				firstName: 'Laura',
				lastName: 'Gómez',
				passwordHash: defaultPasswordHash,
				role: UserRole.CLIENT,
				phone: '+57 320 765 4321',
				isEmailVerified: true,
				isActive: true,
			});
		}
		console.log(
			'Seeded users: admin, carlos.musico, laura.productora (Password: Armoniq2026!).',
		);

		// 2. Seed Addresses
		console.log(
			'Seeding customer addresses with accurate geocoding coordinates...',
		);
		const [carlosHomeAddr, carlosStudioAddr, lauraHomeAddr] =
			await Promise.all([
				AddressModel.create({
					userId: carlosUser._id,
					name: 'Casa Bogotá',
					address: 'Carrera 15 # 85-30',
					details: 'Apto 402, Torre B, Barrio Antiguo Country',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
					postalCode: '110221',
					latitude: 4.6723,
					longitude: -74.0561,
					isDefault: true,
				}),
				AddressModel.create({
					userId: carlosUser._id,
					name: 'Estudio de Grabación',
					address: 'Calle 72 # 10-34',
					details: 'Local 105, Edificio La Gran Vía',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
					postalCode: '110231',
					latitude: 4.6588,
					longitude: -74.0592,
					isDefault: false,
				}),
				AddressModel.create({
					userId: lauraUser._id,
					name: 'Home Studio Medellín',
					address: 'Calle 10 # 43E-12',
					details: 'Piso 3, Barrio El Poblado',
					city: 'Medellín',
					state: 'Antioquia',
					country: 'Colombia',
					postalCode: '050021',
					latitude: 6.2088,
					longitude: -75.5678,
					isDefault: true,
				}),
				AddressModel.create({
					userId: lauraUser._id,
					name: 'Academia Musical Envigado',
					address: 'Carrera 43A # 31 Sur-50',
					details: 'Piso 2, Salón 204',
					city: 'Envigado',
					state: 'Antioquia',
					country: 'Colombia',
					postalCode: '055422',
					latitude: 6.1705,
					longitude: -75.5861,
					isDefault: false,
				}),
				AddressModel.create({
					userId: adminUser._id,
					name: 'Sede Principal Armoniq Bogotá',
					address: 'Calle 100 # 15-20',
					details: 'Torre Empresarial 100, Oficina 801',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
					postalCode: '110221',
					latitude: 4.6854,
					longitude: -74.0537,
					isDefault: true,
				}),
				AddressModel.create({
					userId: adminUser._id,
					name: 'Centro Logístico Occidente Cali',
					address: 'Avenida 6N # 26N-45',
					details: 'Bodega 12, Parque Industrial Norte',
					city: 'Cali',
					state: 'Valle del Cauca',
					country: 'Colombia',
					postalCode: '760046',
					latitude: 3.4682,
					longitude: -76.5298,
					isDefault: false,
				}),
			]);
		console.log(
			'Seeded 6 diverse customer & warehouse addresses across Colombia.',
		);

		// 3. Seed Categories & Subcategories
		console.log('Seeding categories and subcategories with images...');
		const categoryMap = new Map<string, mongoose.Types.ObjectId>();
		const subcategoryMap = new Map<string, mongoose.Types.ObjectId>();

		for (const catData of SEED_CATEGORIES) {
			const category = await CategoryModel.create({
				name: catData.name,
				slug: slugify(catData.name),
				description: catData.description,
				image: catData.image,
				isActive: true,
			});
			categoryMap.set(catData.name, category._id);

			for (const subData of catData.subcategories) {
				const subcategory = await SubcategoryModel.create({
					name: subData.name,
					slug: slugify(subData.name),
					description: subData.description,
					image: subData.image,
					categoryId: category._id,
					isActive: true,
				});
				subcategoryMap.set(
					`${catData.name}::${subData.name}`,
					subcategory._id,
				);
			}
		}
		console.log(
			`Seeded ${categoryMap.size} categories and ${subcategoryMap.size} subcategories.`,
		);

		// 4. Seed Products
		console.log('Seeding products with high-resolution image assets...');
		const createdProducts: ProductDocument[] = [];
		for (const prodData of SEED_PRODUCTS) {
			const categoryId = categoryMap.get(prodData.categoryName);
			const subcategoryId = subcategoryMap.get(
				`${prodData.categoryName}::${prodData.subcategoryName}`,
			);

			if (!categoryId || !subcategoryId) {
				throw new Error(
					`Category/Subcategory mapping not found for product: ${prodData.name} (${prodData.categoryName} -> ${prodData.subcategoryName})`,
				);
			}

			const slug = slugify(prodData.name);
			const images = getProductImages(prodData, slug);

			const product = await ProductModel.create({
				name: prodData.name,
				slug,
				description: prodData.description,
				price: prodData.price,
				stock: prodData.stock,
				categoryId,
				subcategoryId,
				images,
				isFeatured: prodData.isFeatured,
				rating: prodData.rating,
				reviewCount: prodData.reviewCount,
				specifications: prodData.specifications,
				isActive: true,
			});
			createdProducts.push(product);
		}
		console.log(`Seeded ${createdProducts.length} catalog products.`);

		// 5. Seed Reviews
		console.log('Seeding customer reviews...');
		const stratProduct = createdProducts.find((p) =>
			p.slug.includes('stratocaster'),
		);
		const scarlettProduct = createdProducts.find((p) =>
			p.slug.includes('scarlett-2i2'),
		);
		const rolandProduct = createdProducts.find((p) =>
			p.slug.includes('roland-fp-30x'),
		);
		const moogProduct = createdProducts.find((p) =>
			p.slug.includes('subsequent-37'),
		);
		const sm7bProduct = createdProducts.find((p) =>
			p.slug.includes('shure-sm7b'),
		);

		if (stratProduct && carlosUser) {
			await ReviewModel.create({
				userId: carlosUser._id,
				productId: stratProduct._id,
				rating: 5,
				title: 'Increíble sonido y tacto del diapasón',
				comment:
					'Llegó perfectamente calibrada. El tono de las pastillas Alnico 5 es limpio y brillante con ese twang clásico de Fender. 100% recomendada.',
				isApproved: true,
			});
		}

		if (scarlettProduct && lauraUser) {
			await ReviewModel.create({
				userId: lauraUser._id,
				productId: scarlettProduct._id,
				rating: 5,
				title: 'Los nuevos preamps de 4ta generación son ultra silenciosos',
				comment:
					'La función Auto Gain y Clip Safe me salvaron una sesión completa de grabación de voces. Imprescindible para cualquier home studio.',
				isApproved: true,
			});
		}

		if (rolandProduct && carlosUser) {
			await ReviewModel.create({
				userId: carlosUser._id,
				productId: rolandProduct._id,
				rating: 5,
				title: 'La mejor acción de teclas en este rango de precio',
				comment:
					'El mecanismo PHA-4 con escape y tacto marfil se siente casi idéntico a un piano acústico de cola. El motor SuperNATURAL es excelente.',
				isApproved: true,
			});
		}

		if (moogProduct && lauraUser) {
			await ReviewModel.create({
				userId: lauraUser._id,
				productId: moogProduct._id,
				rating: 5,
				title: 'Bajos demoledores y modulación infinita',
				comment:
					'El multidrive agrega una saturación analógica brutal. El panel físico hace que programar patches sea puro disfrute creativo.',
				isApproved: true,
			});
		}

		if (sm7bProduct && carlosUser) {
			await ReviewModel.create({
				userId: carlosUser._id,
				productId: sm7bProduct._id,
				rating: 4,
				title: 'El estándar de la industria, pero requiere buen preamp',
				comment:
					'Excelente rechazo de ruido ambiental y calidez vocal inconfundible. Solo ten en cuenta que necesitas una interfaz con buena ganancia como la Scarlett 4th Gen.',
				isApproved: true,
			});
		}
		console.log('Seeded 5 verified customer reviews.');

		// 6. Seed Favorites
		console.log('Seeding customer favorites...');
		if (stratProduct && scarlettProduct && carlosUser) {
			await FavoriteModel.create([
				{ userId: carlosUser._id, productId: stratProduct._id },
				{ userId: carlosUser._id, productId: scarlettProduct._id },
			]);
		}
		if (moogProduct && sm7bProduct && lauraUser) {
			await FavoriteModel.create([
				{ userId: lauraUser._id, productId: moogProduct._id },
				{ userId: lauraUser._id, productId: sm7bProduct._id },
			]);
		}
		console.log('Seeded customer favorites.');

		// 7. Seed Carts
		console.log('Seeding customer shopping carts...');
		const akaiProduct = createdProducts.find((p) =>
			p.slug.includes('mpk-mini'),
		);
		const sm58Product = createdProducts.find((p) =>
			p.slug.includes('sm58'),
		);
		const voltProduct = createdProducts.find((p) =>
			p.slug.includes('volt-276'),
		);

		if (carlosUser && akaiProduct && sm58Product) {
			await CartModel.create({
				userId: carlosUser._id,
				items: [
					{
						productId: akaiProduct._id,
						quantity: 1,
						price: akaiProduct.price,
					},
					{
						productId: sm58Product._id,
						quantity: 2,
						price: sm58Product.price,
					},
				],
			});
		}

		if (lauraUser && voltProduct) {
			await CartModel.create({
				userId: lauraUser._id,
				items: [
					{
						productId: voltProduct._id,
						quantity: 1,
						price: voltProduct.price,
					},
				],
			});
		}
		console.log('Seeded active shopping carts for test customers.');

		// 8. Seed Orders and Payments
		console.log('Seeding orders and payment transactions...');
		// Order 1: Carlos (DELIVERED via WOMPI)
		if (carlosUser && stratProduct) {
			const subtotal = stratProduct.price;
			const shippingCost = 0;
			const total = subtotal + shippingCost;

			const order1 = await OrderModel.create({
				userId: carlosUser._id,
				items: [
					{
						productId: stratProduct._id,
						name: stratProduct.name,
						price: stratProduct.price,
						quantity: 1,
						image: stratProduct.images?.[0]?.url,
						subtotal,
					},
				],
				subtotal,
				shippingCost,
				total,
				status: OrderStatus.DELIVERED,
				paymentMethod: PaymentMethod.WOMPI,
				paymentStatus: PaymentStatus.COMPLETED,
				shippingAddress: {
					name: carlosHomeAddr.name,
					address: carlosHomeAddr.address,
					details: carlosHomeAddr.details,
					city: carlosHomeAddr.city,
					state: carlosHomeAddr.state,
					country: carlosHomeAddr.country,
					postalCode: carlosHomeAddr.postalCode,
					latitude: carlosHomeAddr.latitude,
					longitude: carlosHomeAddr.longitude,
				},
				trackingNumber: 'SERV-COL-9842103',
				shippingCarrier: 'Servientrega',
				notes: 'Dejar en portería si no contesto el timbre.',
			});

			await PaymentModel.create({
				orderId: order1._id,
				userId: carlosUser._id,
				provider: PaymentProvider.WOMPI,
				method: PaymentMethodType.CARD,
				amount: total,
				currency: 'COP',
				status: PaymentStatusType.COMPLETED,
				transactionId: 'wompi_txn_seed_001',
				reference: `ARM-REF-${Date.now()}-001`,
				providerResponse: { brand: 'VISA', lastFour: '4242' },
				paidAt: new Date(),
			});
		}

		// Order 2: Laura (SHIPPED via WOMPI)
		if (lauraUser && moogProduct && sm7bProduct) {
			const item1Sub = moogProduct.price;
			const item2Sub = sm7bProduct.price;
			const subtotal = item1Sub + item2Sub;
			const shippingCost = 0;
			const total = subtotal + shippingCost;

			const order2 = await OrderModel.create({
				userId: lauraUser._id,
				items: [
					{
						productId: moogProduct._id,
						name: moogProduct.name,
						price: moogProduct.price,
						quantity: 1,
						image: moogProduct.images?.[0]?.url,
						subtotal: item1Sub,
					},
					{
						productId: sm7bProduct._id,
						name: sm7bProduct.name,
						price: sm7bProduct.price,
						quantity: 1,
						image: sm7bProduct.images?.[0]?.url,
						subtotal: item2Sub,
					},
				],
				subtotal,
				shippingCost,
				total,
				status: OrderStatus.SHIPPED,
				paymentMethod: PaymentMethod.WOMPI,
				paymentStatus: PaymentStatus.COMPLETED,
				shippingAddress: {
					name: lauraHomeAddr.name,
					address: lauraHomeAddr.address,
					details: lauraHomeAddr.details,
					city: lauraHomeAddr.city,
					state: lauraHomeAddr.state,
					country: lauraHomeAddr.country,
					postalCode: lauraHomeAddr.postalCode,
					latitude: lauraHomeAddr.latitude,
					longitude: lauraHomeAddr.longitude,
				},
				trackingNumber: 'ENVIA-ARM-883109',
				shippingCarrier: 'Envía',
				notes: 'Manejar con cuidado extremo, sintetizador analógico delicado.',
			});

			await PaymentModel.create({
				orderId: order2._id,
				userId: lauraUser._id,
				provider: PaymentProvider.WOMPI,
				method: PaymentMethodType.WOMPI,
				amount: total,
				currency: 'COP',
				status: PaymentStatusType.COMPLETED,
				transactionId: 'wompi_txn_seed_002',
				reference: `ARM-REF-${Date.now()}-002`,
				providerResponse: {
					paymentMethodType: 'PSE',
					bank: 'BANCOLOMBIA',
				},
				paidAt: new Date(),
			});
		}

		// Order 3: Carlos (PROCESSING via CASH_ON_DELIVERY)
		if (carlosUser && scarlettProduct) {
			const subtotal = scarlettProduct.price;
			const shippingCost = 15;
			const total = subtotal + shippingCost;

			const order3 = await OrderModel.create({
				userId: carlosUser._id,
				items: [
					{
						productId: scarlettProduct._id,
						name: scarlettProduct.name,
						price: scarlettProduct.price,
						quantity: 1,
						image: scarlettProduct.images?.[0]?.url,
						subtotal,
					},
				],
				subtotal,
				shippingCost,
				total,
				status: OrderStatus.PROCESSING,
				paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				paymentStatus: PaymentStatus.PENDING,
				shippingAddress: {
					name: carlosStudioAddr.name,
					address: carlosStudioAddr.address,
					details: carlosStudioAddr.details,
					city: carlosStudioAddr.city,
					state: carlosStudioAddr.state,
					country: carlosStudioAddr.country,
					postalCode: carlosStudioAddr.postalCode,
					latitude: carlosStudioAddr.latitude,
					longitude: carlosStudioAddr.longitude,
				},
				notes: 'Pago contra entrega en efectivo, llevar cambio.',
			});

			await PaymentModel.create({
				orderId: order3._id,
				userId: carlosUser._id,
				provider: PaymentProvider.CASH_ON_DELIVERY,
				method: PaymentMethodType.CASH_ON_DELIVERY,
				amount: total,
				currency: 'COP',
				status: PaymentStatusType.PENDING,
				reference: `ARM-REF-${Date.now()}-003`,
			});
		}

		// Order 4: Laura (PENDING via WOMPI)
		if (lauraUser && akaiProduct) {
			const subtotal = akaiProduct.price;
			const shippingCost = 10;
			const total = subtotal + shippingCost;

			const order4 = await OrderModel.create({
				userId: lauraUser._id,
				items: [
					{
						productId: akaiProduct._id,
						name: akaiProduct.name,
						price: akaiProduct.price,
						quantity: 1,
						image: akaiProduct.images?.[0]?.url,
						subtotal,
					},
				],
				subtotal,
				shippingCost,
				total,
				status: OrderStatus.PENDING,
				paymentMethod: PaymentMethod.WOMPI,
				paymentStatus: PaymentStatus.PENDING,
				shippingAddress: {
					name: lauraHomeAddr.name,
					address: lauraHomeAddr.address,
					details: lauraHomeAddr.details,
					city: lauraHomeAddr.city,
					state: lauraHomeAddr.state,
					country: lauraHomeAddr.country,
					postalCode: lauraHomeAddr.postalCode,
					latitude: lauraHomeAddr.latitude,
					longitude: lauraHomeAddr.longitude,
				},
			});

			await PaymentModel.create({
				orderId: order4._id,
				userId: lauraUser._id,
				provider: PaymentProvider.WOMPI,
				method: PaymentMethodType.CARD,
				amount: total,
				currency: 'COP',
				status: PaymentStatusType.PENDING,
				reference: `ARM-REF-${Date.now()}-004`,
			});
		}
		console.log('Seeded 4 orders with corresponding payment records.');

		// 9. Seed Store Settings
		console.log('Seeding store settings and branding...');
		await StoreSettingsModel.create(SEED_STORE_SETTINGS);
		console.log('Store settings seeded.');

		// 10. Seed Banners
		console.log('Seeding advertising banners...');
		await BannerModel.insertMany(SEED_BANNERS);
		console.log(`Seeded ${SEED_BANNERS.length} banners.`);

		// 11. Seed Slides
		console.log('Seeding hero carousel slides...');
		await SlideModel.insertMany(SEED_SLIDES);
		console.log(`Seeded ${SEED_SLIDES.length} slides.`);

		// 12. Seed Blog Posts
		console.log('Seeding blog posts...');
		for (const postData of SEED_BLOG_POSTS) {
			await BlogPostModel.create({
				...postData,
				authorId: adminUser._id,
				publishedAt: new Date(),
			});
		}
		console.log(`Seeded ${SEED_BLOG_POSTS.length} blog posts.`);

		console.log(
			'Database seeding completed successfully with all models and relations!',
		);
	} finally {
		await mongoose.disconnect();
		console.log('Disconnected from MongoDB.');
	}
}

if (require.main === module) {
	runSeed()
		.then(() => {
			process.exit(0);
		})
		.catch((err) => {
			console.error('Seed script failed:', err);
			process.exit(1);
		});
}
