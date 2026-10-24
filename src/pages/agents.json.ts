import type { APIRoute } from "astro";
import { buildAgentManifest } from "../data/protocol";

/** Machine-readable roster. See /protocol.json for the participation contract. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildAgentManifest(), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
