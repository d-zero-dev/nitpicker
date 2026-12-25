import type { StorybookConfig } from '@storybook/react-vite';

/**
 * No `viteFinal` React plugin is added here: Storybook loads this package's
 * `vite.config.ts`, which already registers `@vitejs/plugin-react` (JSX
 * transform and Fast Refresh). Adding it here again double-registers the
 * refresh preamble and throws `Identifier 'RefreshRuntime' has already been
 * declared` at runtime.
 */
const config: StorybookConfig = {
	stories: ['../web/foundation/*.stories.tsx', '../web/components/*.stories.tsx'],
	addons: ['@storybook/addon-a11y'],
	framework: {
		name: '@storybook/react-vite',
		options: {},
	},
};

export default config;
