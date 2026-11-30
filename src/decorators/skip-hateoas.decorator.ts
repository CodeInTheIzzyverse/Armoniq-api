import { SetMetadata, CustomDecorator } from '@nestjs/common';

export const SKIP_HATEOAS_KEY = 'skipHateoas';

/**
 * Decorator to skip automatic HATEOAS link enrichment for a controller or route handler.
 */
export const SkipHateoas = (): CustomDecorator<string> =>
	SetMetadata(SKIP_HATEOAS_KEY, true);
