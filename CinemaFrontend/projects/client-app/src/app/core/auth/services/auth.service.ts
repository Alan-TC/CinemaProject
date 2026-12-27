import { inject, linkedSignal, Service, Signal } from '@angular/core';
import { environment } from '../../../environment/environment';
import { map, Observable, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { ITokens } from '../models/tokens.interface';
import { BaseJwtAuthService, IAuthJwtTokens } from 'shared-lib/auth';
import { toSignal } from '@angular/core/rxjs-interop';

@Service()
export class AuthService extends BaseJwtAuthService {
  private readonly REQUEST_URL = `${environment.apiUrl}`;
  private readonly _httpClient = inject(HttpClient);

  private _isLoggedInByValidate: Signal<boolean> = toSignal(this.validateTokens(), { initialValue: false });
  isLoggedId = linkedSignal((() => this._isLoggedInByValidate()));

  login(email: string, password: string): Observable<ITokens> {
    return this._httpClient.post<ITokens>(
      this.getLoginUrlFullPath(), { email, password })
      .pipe(
        map((response) => {
          this.saveTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
          this.isLoggedId.set(true);
          return response;
        })
      );
  }

  protected override fetchRefreshToken(tokens: IAuthJwtTokens): Observable<IAuthJwtTokens> {
    return this._httpClient.post<ITokens>(
      this.getRefreshUrlFullPath(), { refreshToken: tokens.refreshToken }
    ).pipe(
      tap({
        next: () => this.isLoggedId.set(true),
        error: () => this.isLoggedId.set(false)
      })
    );
  }

  override getLoginPageRedirectUrl(): string {
    return 'login';
  }

  override getRefreshUrlFullPath(): string {
    return this.REQUEST_URL + '/authentication/refresh';
  }

  override getLoginUrlFullPath(): string {
    return this.REQUEST_URL + '/authentication/login';
  }
}
