// The whole starter kit: the Lit subclasses, the CSS and a README.
import type { APIRoute } from 'astro';
import { kitFiles } from '../../lib/starter-kit.ts';
import { zip } from '../../lib/zip.ts';

export const GET: APIRoute = () =>
  new Response(zip(kitFiles()), {
    headers: { 'Content-Type': 'application/zip' },
  });
