import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { cli: 'src/cli.ts' },
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: false,
  banner: { js: '#!/usr/bin/env node' },
  // Keep packages with data files (fonts, icons) and native code external.
  external: [/^@fontsource-variable\//, 'lucide-static', 'sharp', 'wrangler'],
});
