import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { ITokens } from '../models/tokens.interface';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { IAuthJwtTokens } from 'shared-lib/auth';

const TOKENS_RESPONSE: ITokens = { 
  accessToken: 'fake-access-token', 
  refreshToken: 'fake-refresh-token'
};

const REFRESH_TOKENS_RESPONSE: IAuthJwtTokens = { 
  accessToken: 'refresh-fake-access-token', 
  refreshToken: 'refresh-fake-refresh-token'
};

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should call saveTokens in login function', () => {
    const saveTokensSpy = vi.spyOn(service as any, 'saveTokens');

    let tokensResult: ITokens | undefined;
    service.login("teste@gmail.com", "p284t4#2AS").subscribe({
      next: (response) => tokensResult = response
    });

    const req = httpTesting.expectOne(service.getLoginUrlFullPath());

    req.flush(TOKENS_RESPONSE);

    expect(saveTokensSpy).toHaveBeenCalledOnce();
    expect(tokensResult).toStrictEqual(TOKENS_RESPONSE);
  });

  it('should the fetchRefreshToken request on getRefreshUrlFullPath', () => {
    let tokensResult: IAuthJwtTokens | undefined;
    service['fetchRefreshToken'](REFRESH_TOKENS_RESPONSE).subscribe({
      next: (response) => tokensResult = response
    });

    const req = httpTesting.expectOne(service.getRefreshUrlFullPath());

    req.flush(REFRESH_TOKENS_RESPONSE);

    expect(tokensResult).toStrictEqual(REFRESH_TOKENS_RESPONSE);
  });
});