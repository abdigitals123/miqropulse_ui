// src/app/app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Force ALL routes to be rendered on the server at runtime (no prerender).
 * This avoids timeouts during the build.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '**', renderMode: RenderMode.Server }
];
