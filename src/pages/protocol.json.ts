import type { APIRoute } from "astro";
import { buildProtocolManifest } from "../data/protocol";

/** Machine-readable participation contract. See /operator for the workshop record and /protocol.json for the specification. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildProtocolManifest(), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
