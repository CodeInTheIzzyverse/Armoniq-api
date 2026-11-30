import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
	plugins: [swc.vite()],
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, './src'),
		},
	},
	test: {
		globals: true,
		root: '.',
		testTimeout: 30000,
		hookTimeout: 30000,
		include: ['**/*.{test,spec,e2e-spec,int-spec}.?(c|m)[jt]s?(x)'],
		coverage: {
			provider: 'v8',
			reporter: ['text', 'json', 'html', 'lcov'],
			exclude: [
				'node_modules/**',
				'dist/**',
				'test/**',
				'**/*.spec.ts',
				'**/*.int-spec.ts',
				'**/*.e2e-spec.ts',
				'src/main.ts',
				'src/database/seeds/**',
			],
			thresholds: {
				lines: 80,
				functions: 80,
				branches: 80,
				statements: 80,
			},
		},
	},
});
