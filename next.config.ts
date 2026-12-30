import type { NextConfig } from 'next';
/** No GitHub Pages o site fica em /nome-do-repositorio. */
const base = process.env.BASE ?? '';
const config: NextConfig = { output: 'export', trailingSlash: true, basePath: base, images: { unoptimized: true }, env: { NEXT_PUBLIC_BASE: base }, experimental: { cpus: 2 } };
export default config;
