import type { APIRoute } from 'astro';
import { buildProtocolManifest } from '../data/protocol';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildProtocolManifest(), null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
