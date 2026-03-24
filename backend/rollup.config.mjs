import resolve from '@rollup/plugin-node-resolve';
import commonJS from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import json from '@rollup/plugin-json';

const banner = `
"use strict";
`;

export default {
  input: './src/main.ts',
  output: {
    file: 'build/index.js',
    format: 'esm',
    sourcemap: false,
    banner: '',
  },
  external: ['nakama-runtime'],
  treeshake: false,
  plugins: [
    resolve(),
    commonJS(),
    json(),
    typescript(),
  ],
};