import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {contentTest, splitDictionary} from './server/langSplit.ts';

let isContent: ((key: string) => boolean) | undefined;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // src/i18n/lang/ru.json?core and ?more: the two halves of a language (server/langSplit.ts).
      {
        name: 'split-dictionaries',
        enforce: 'pre' as const,
        load(id: string) {
          const match = /^(.*\/i18n\/lang\/[a-z]+\.json)\?(core|more)$/.exec(id);
          if (!match) return null;
          isContent ??= contentTest(__dirname);
          const dict = JSON.parse(fs.readFileSync(match[1], 'utf8')) as Record<string, string>;
          const half = JSON.stringify(splitDictionary(dict, isContent)[match[2] as 'core' | 'more']);
          // As a string for JSON.parse: a browser reads that faster than a big object in the code.
          return { code: `export default JSON.parse(${JSON.stringify(half)});`, moduleType: 'js' as const };
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      // dist/.vite/manifest.json lists the files of every page, so the server can tell the browser to load the
      // chunk of the page it asks for together with the main bundle (server/preload.ts).
      manifest: true,
      // The libraries stand in files of their own: they stay the same from one version of the site to the next, so
      // somebody who comes back after an update downloads only what changed. All icons in one file, instead of a file
      // of a few hundred bytes for every icon that two pages share.
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/, priority: 4 },
              { name: 'chess', test: /node_modules[\\/]chess\.js[\\/]/, priority: 3 },
              { name: 'board', test: /node_modules[\\/]chessground[\\/].*\.js$/, priority: 2 },
              { name: 'icons', test: /src[\\/]components[\\/](?:icons|iconPaths)\.tsx?$/, priority: 1 },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
