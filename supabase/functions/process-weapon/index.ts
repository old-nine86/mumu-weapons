import { handler } from './core.mjs';
import { configuration, dependencies } from './runtime.mjs';
// Custom receipt auth is checked server-side on EVERY request. See deployment gates in docs.
const config=configuration((name:string)=>Deno.env.get(name));
Deno.serve(handler(dependencies(config),config));
