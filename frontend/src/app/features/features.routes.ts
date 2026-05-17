import { Routes } from '@angular/router';

export const FEATURES_ROUTES: Routes = [
  // Auth routes WITHOUT header/footer
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.routes').then(m => m.AUTH_ROUTES)
  },
  // Public pages WITH header/footer
  {
    path: '',
    loadComponent: () => import('../shared/layout/public-layout/public-layout.component').then(m => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'resources',
        loadComponent: () => import('./resources/resources.component').then(m => m.ResourcesComponent)
      },
      {
        path: 'about',
        loadComponent: () => import('./about/about.component').then(m => m.AboutComponent)
      },
      {
        path: 'contact',
        loadComponent: () => import('./contact/contact.component').then(m => m.ContactComponent)
      }
    ]
  }
];
