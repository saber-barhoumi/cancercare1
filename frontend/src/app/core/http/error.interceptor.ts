import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Handle 401 Unauthorized
        if (error.status === 401) {
          localStorage.removeItem('cc_access_token');
          localStorage.removeItem('cc_refresh_token');
          localStorage.removeItem('cc_user');
          this.router.navigateByUrl('/auth/login');
        }

        // Handle 403 Forbidden
        if (error.status === 403) {
          this.router.navigateByUrl('/');
        }

        return throwError(() => error);
      })
    );
  }
}
