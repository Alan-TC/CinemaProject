import { inject, Service } from '@angular/core';
import { environment } from '../../../environment/environment';
import { map, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { ITokens } from '../models/tokens.interface';
import { IAuthJwtTokens, BaseJwtAuthService } from 'shared-lib/auth';

@Service()
export class AuthService extends BaseJwtAuthService {
  private readonly REQUEST_URL = `${environment.apiUrl}`;
  private readonly _httpClient = inject(HttpClient);

  login(email: string, password: string): Observable<ITokens> {
    return this._httpClient.post<ITokens>(
      this.getLoginUrlFullPath(), { email, password })
      .pipe(
        map((response) => {
          this.saveTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
          return response;
        })
      );
  }
  
  protected override fetchRefreshToken(tokens: IAuthJwtTokens): Observable<IAuthJwtTokens> {
    return this._httpClient.post<ITokens>(
      this.getRefreshUrlFullPath(), { refreshToken: tokens.refreshToken }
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
