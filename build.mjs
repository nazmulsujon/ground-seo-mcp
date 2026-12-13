import { build } from 'esbuild';

// cheerio's URL and byte-decoding helpers are not used here; leaving their libraries out halves the file.
const unused = {
  name: 'unused',
  setup(b) {
    b.onResolve({ filter: /^(undici|encoding-sniffer)$/ }, (a) => ({ path: a.path, namespace: 'unused' }));
    b.onLoad({ filter: /.*/, namespace: 'unused' }, () => ({ contents: 'module.exports = {};', loader: 'js' }));
  },
};

await build({
  plugins: [unused],
  minifySyntax: true,
  minifyWhitespace: true,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/groundseo.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  legalComments: 'eof',
  banner: {
    js: ['#!/usr/bin/env node', "import { createRequire } from 'node:module';", 'const require = createRequire(import.meta.url);'].join('\n'),
  },
  logLevel: 'info',
});
