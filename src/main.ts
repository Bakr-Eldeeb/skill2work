import { isDevMode } from '@angular/core';
import { environment } from './environments/environment';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideRouter,
  withInMemoryScrolling,
  withComponentInputBinding,
  withHashLocation,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app/app';
import { routes } from './app/app.routes';
bootstrapApplication(App, {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withComponentInputBinding(),
      ...(environment.githubPages ? [withHashLocation()] : []),
    ),
    provideHttpClient(),
  ],
}).then(() => {
  if (!isDevMode() && 'serviceWorker' in navigator && window.isSecureContext) {
    const cachePublicAssets = () => {
      navigator.serviceWorker.register(new URL('s2w-cache.js', document.baseURI), { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(registration => {
          const urls = performance.getEntriesByType('resource').map(entry => entry.name);
          registration.active?.postMessage({ type: 'WARM_PUBLIC_ASSETS', urls });
        }).catch(() => {});
    };
    if (document.readyState === 'complete') window.setTimeout(cachePublicAssets, 400);
    else window.addEventListener('load', cachePublicAssets, { once: true });
  }
}).catch(error => {
  console.error(error);
  const status = document.querySelector('#boot-status');
  if(status) status.textContent = 'Unable to load Skill2Work. Please refresh the page.';
});
