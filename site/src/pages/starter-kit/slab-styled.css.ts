// The starter kit's CSS half, in one file.
import type { APIRoute } from 'astro';
import { bundleCss } from '../../lib/starter-kit.ts';

export const GET: APIRoute = () =>
  new Response(bundleCss(), {
    headers: { 'Content-Type': 'text/css; charset=utf-8' },
  });
