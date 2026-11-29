// Custom review-key authorization is enforced server-side in core + existing Postgres RPC.
// Deployment requires explicit owner approval; see docs/AI_REFINEMENT.md.
import { handler } from './core.mjs';
import { configuration, dependencies } from './runtime.mjs';
const config = configuration((name: string) => Deno.env.get(name));
Deno.serve(handler(dependencies(config), config));
