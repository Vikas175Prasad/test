import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

// Formly imports for global configuration
import { FormlyModule } from '@ngx-formly/core';
import { FormlyBootstrapModule } from '@ngx-formly/bootstrap';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { FormlyFieldMatSelectSearch } from './app';
import { importProvidersFrom } from '@angular/core';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), // register Formly with custom type globally
    importProvidersFrom(
      FormlyModule.forRoot({
        types: [
          { name: 'mat-select-search', component: FormlyFieldMatSelectSearch, wrappers: ['form-field'] }
        ]
      }),
      FormlyBootstrapModule
    ),
  ]
};
