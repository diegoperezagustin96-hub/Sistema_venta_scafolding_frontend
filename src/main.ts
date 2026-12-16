import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet, provideRouter } from '@angular/router';
import { routes } from './app/app.routes';
import { sessionInterceptor } from './app/core/auth';

@Component({ selector: 'app-root', imports: [RouterOutlet], template: '<router-outlet />' })
class App {}

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection(), provideRouter(routes), provideHttpClient(withInterceptors([sessionInterceptor]))],
}).catch(error => console.error(error));
