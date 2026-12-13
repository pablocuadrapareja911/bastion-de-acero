import {defineConfig} from 'vite';
import {crateAtlasAssets} from './tools/crate-atlas-assets.mjs';

export default defineConfig({
  base: './',
  plugins: [crateAtlasAssets()],
  oxc: {jsx: {runtime: 'automatic'}},
});
