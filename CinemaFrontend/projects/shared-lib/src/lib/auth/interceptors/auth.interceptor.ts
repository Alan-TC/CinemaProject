import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { BaseJwtAuthService } from 'shared-lib/auth';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(BaseJwtAuthService);
  const router = inject(Router);

  const token = authService.getAccessToken()?.trim();
  let newRequest = request;
  if (token) {
    newRequest = addTokenHeader(request, token);
  }

  return next(newRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 
        && !request.url.startsWith(authService.getLoginUrlFullPath())
        && !request.url.startsWith(authService.getRefreshUrlFullPath())) {
        return handle401Error(newRequest, next, authService, router);
      }
      return throwError(() => error);
    })
  );
};


function handle401Error(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: BaseJwtAuthService,
  router: Router
) {
    return authService.tryToRefreshAccessToken().pipe(
      switchMap((token) => {
        return next(addTokenHeader(request, token))
      }),
      catchError((error: HttpErrorResponse) => {
        router.navigate([authService.getLoginPageRedirectUrl()], {
          queryParams: { returnUrl: router.url }
        });
        return throwError(() => error);
      })
    )
}

function addTokenHeader(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });
}