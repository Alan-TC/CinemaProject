import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { BaseJwtAuthService } from 'shared-lib/auth';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(BaseJwtAuthService);
  const router = inject(Router);
  
  return authService.validateTokens().pipe(
    map((isValid) =>
      isValid
        ? true
        : router.createUrlTree([authService.getLoginPageRedirectUrl()], {
          queryParams: { returnUrl: state.url }
        }))
    );
};
