import { describe, it, expect } from 'vitest';
import { slugify } from '../../../src/utils/slug';

describe('slugify', () => {
	it('should convert text to lowercase and replace spaces with hyphens', () => {
		expect(slugify('Electric Guitars')).toBe('electric-guitars');
	});

	it('should normalize accents and diacritics', () => {
		expect(slugify('Batería Electrónica')).toBe('bateria-electronica');
		expect(slugify('Canción & Música')).toBe('cancion-musica');
	});

	it('should remove special characters and symbols', () => {
		expect(slugify('Fender Stratocaster @ Special #1!*')).toBe(
			'fender-stratocaster-special-1',
		);
	});

	it('should collapse multiple consecutive hyphens into a single hyphen', () => {
		expect(slugify('Hello --- World')).toBe('hello-world');
	});

	it('should trim leading and trailing hyphens', () => {
		expect(slugify(' - Test String - ')).toBe('test-string');
	});

	it('should handle empty or whitespace string', () => {
		expect(slugify('')).toBe('');
		expect(slugify('   ')).toBe('');
	});
});
