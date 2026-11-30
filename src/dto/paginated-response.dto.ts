import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HateoasLinkDto } from './hateoas.dto';

export class PaginationMeta {
	@ApiProperty({
		description: 'Current page number',
		example: 1,
	})
	page!: number;

	@ApiProperty({
		description: 'Number of items per page',
		example: 10,
	})
	limit!: number;

	@ApiProperty({
		description: 'Total number of items',
		example: 100,
	})
	total!: number;

	@ApiProperty({
		description: 'Total number of pages',
		example: 10,
	})
	pages!: number;

	@ApiProperty({
		description: 'Whether there is a next page',
		example: true,
	})
	hasNextPage!: boolean;

	@ApiProperty({
		description: 'Whether there is a previous page',
		example: false,
	})
	hasPreviousPage!: boolean;
}

export class PaginatedResponseDto<T> {
	@ApiProperty({
		description: 'Array of items',
		isArray: true,
	})
	data!: T[];

	@ApiProperty({
		description: 'Pagination metadata',
		type: PaginationMeta,
	})
	meta!: PaginationMeta;

	@ApiPropertyOptional({
		description: 'HATEOAS hypermedia links for collection navigation',
		type: 'object',
		additionalProperties: {
			type: 'object',
			properties: {
				href: {
					type: 'string',
					example: '/api/v1/products?page=2&limit=10',
				},
				rel: { type: 'string', example: 'next' },
				method: { type: 'string', example: 'GET' },
				title: { type: 'string', example: 'Next page' },
			},
		},
	})
	_links?: Record<string, HateoasLinkDto>;
}
