import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class HateoasLinkDto {
	@ApiProperty({
		description: 'Target URL of the resource or action',
		example: '/api/v1/products/673f1234abcd',
	})
	href!: string;

	@ApiProperty({
		description: 'Relation identifier defining the semantics of the link',
		example: 'self',
	})
	rel!: string;

	@ApiProperty({
		description: 'HTTP method used to access the linked resource',
		example: 'GET',
		enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
	})
	method!: HttpMethod;

	@ApiPropertyOptional({
		description: 'Human-readable description or title of the action',
		example: 'View product details',
	})
	title?: string;
}

export type HateoasLinks = Record<string, HateoasLinkDto>;

export class HateoasResourceResponseDto<T = unknown> {
	@ApiProperty({
		description: 'Resource data payload',
	})
	data!: T;

	@ApiPropertyOptional({
		description: 'HATEOAS hypermedia navigation links',
		type: 'object',
		additionalProperties: {
			type: 'object',
			properties: {
				href: { type: 'string', example: '/api/v1/products/123' },
				rel: { type: 'string', example: 'self' },
				method: { type: 'string', example: 'GET' },
				title: { type: 'string', example: 'View product' },
			},
		},
	})
	_links?: HateoasLinks;
}
