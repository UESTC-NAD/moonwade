// Bundles everything (code, shaders, fonts) into one offline index.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' });
const b64 = (p) => readFileSync(`node_modules/${p}`).toString('base64');
const face = (f, w, p) => `@font-face{font-family:"${f}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64(p)}) format("woff2")}`;
const A = '@fontsource/alegreya-sans/files/alegreya-sans-latin-';
const fonts = [face('Grenze Gotisch', '100 900', '@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2'), ...[400, 500, 700, 800].map((w) => face('Alegreya Sans', w, `${A}${w}-normal.woff2`))].join('\n');
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*APP*/', () => js);
writeFileSync('index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
