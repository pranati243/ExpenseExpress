import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // iOS fills transparent corners with black; give the touch icon the cobalt background.
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#2743e8' } },
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#2743e8' } },
  },
  images: ['public/logo.svg'],
});
