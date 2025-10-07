// src/app/app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Exclude dynamic routes from prerendering (SSR at runtime instead)
  { path: 'enter-results/:id', renderMode: RenderMode.Server },
  { path: 'view-testreports/:id', renderMode: RenderMode.Server },
  { path: 'view-bill/:patientId', renderMode: RenderMode.Server },
  { path: 'edit/:id', renderMode: RenderMode.Server },
  { path: 'editcustomer/:id', renderMode: RenderMode.Server },
  { path: 'viewcustomer/:id', renderMode: RenderMode.Server },
  { path: 'personal/:id', renderMode: RenderMode.Server },
  { path: 'purchase/:id', renderMode: RenderMode.Server },
  { path: 'lab-report/:id', renderMode: RenderMode.Server },

  // Everything else (static, no params) may be prerendered for speed
  { path: '**', renderMode: RenderMode.Prerender }
];
