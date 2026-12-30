import { defineConfig } from 'astro/config';

const buildMode = process.env.BUILD_MODE || 'production';
const outDir = process.env.SITE_OUT_DIR || (buildMode === 'preview' ? './dist-preview' : './dist-production');

export default defineConfig({
  site: 'https://vpnzhinan.com',
  output: 'static',
  outDir,
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
    assets: '_astro',
  },
  vite: {
    build: {
      sourcemap: false,
    },
  },
});
