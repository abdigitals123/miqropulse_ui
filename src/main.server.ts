import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// ✅ Extend the client config ONLY here with server providers
const serverConfig = {
  ...appConfig,
  providers: [
    ...(appConfig.providers ?? []),
    provideServerRendering(),
  ],
};

export default function bootstrap() {
  return bootstrapApplication(AppComponent, serverConfig);
}
