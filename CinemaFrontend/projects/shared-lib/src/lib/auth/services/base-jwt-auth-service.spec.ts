import { Observable, of, Subject } from 'rxjs';
import { IAuthJwtTokens } from '../models/auth-jwt-tokens';
import { BaseJwtAuthService } from './base-jwt-auth-service';

const fakeTokens: IAuthJwtTokens = {
  accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFDQ0VTUyBUT0tFTiIsImlhdCI6MTc5NjA4MzIwMCwiZXhwIjoxNzk2MTY5NjAwfQ.x6ACTVNn4-6lag68Jgq7L5RlQnFk94eFxx8yD2usV8k",
  refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlJFRlJFU0ggVE9LRU4iLCJpYXQiOjE3OTYwODMyMDAsImV4cCI6MTc5NjI1NjAwMH0.sCMzz4FHIwUOjruF7PZQcLNuHFy05s5BbohsXd6Gu2c"
};

const DATE_BEFORE_BOTH_TOKENS_EXPIRES = new Date(1796083200 * 1000);
const DATE_WHEN_ACCESS_TOKEN_EXPIRES = new Date(1796169660 * 1000);
const DATE_AFTER_BOTH_TOKENS_EXPIRES = new Date(1796256060 * 1000);

class TestBaseJwtAuthService extends BaseJwtAuthService {

  override fetchRefreshToken = vi.fn<(tokens: IAuthJwtTokens) => Observable<IAuthJwtTokens>>();

  override getRefreshUrlFullPath = vi.fn<() => string>();

  override getLoginUrlFullPath = vi.fn<() => string>();

  override getLoginPageRedirectUrl = vi.fn<() => string>();
}

describe('BaseJwtAuthService', () => {
  let testBaseAuthService: TestBaseJwtAuthService;
  let STORAGE_ACCESS_TOKEN_KEY: string;
  let STORAGE_REFRESH_TOKEN_KEY: string;


  function localStorageSaveTokens() {
    localStorage.setItem(STORAGE_ACCESS_TOKEN_KEY, fakeTokens.accessToken);
    localStorage.setItem(STORAGE_REFRESH_TOKEN_KEY, fakeTokens.refreshToken);
  }

  function localStorageRemoveTokens() {
    localStorage.removeItem(STORAGE_ACCESS_TOKEN_KEY);
    localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
  }

  beforeEach(() => {
    testBaseAuthService = new TestBaseJwtAuthService();
    STORAGE_ACCESS_TOKEN_KEY = (testBaseAuthService as any).ACCESS_TOKEN_KEY;
    STORAGE_REFRESH_TOKEN_KEY = (testBaseAuthService as any).REFRESH_TOKEN_KEY;

    localStorageSaveTokens();
  });

  afterEach(() => {
    localStorageRemoveTokens();
  });

  it('should call fetchRefreshToken as saveTokens only once when 3 request are made', () => {
    const saveTokensCall = vi.spyOn(testBaseAuthService as any, 'saveTokens');
    const refreshSubject = new Subject<IAuthJwtTokens>();

    testBaseAuthService.fetchRefreshToken.mockReturnValue(refreshSubject.asObservable());

    let result1: string | undefined = undefined;
    let result2: string | undefined = undefined;
    let result3: string | undefined = undefined;

    testBaseAuthService.tryToRefreshAccessToken().subscribe(value => result1 = value);
    testBaseAuthService.tryToRefreshAccessToken().subscribe(value => result2 = value);
    testBaseAuthService.tryToRefreshAccessToken().subscribe(value => result3 = value);

    expect(testBaseAuthService.fetchRefreshToken).toHaveBeenCalledOnce();
    expect(result1).toBeUndefined();
    expect(result2).toBeUndefined();
    expect(result3).toBeUndefined();

    refreshSubject.next(fakeTokens);
    refreshSubject.complete();

    expect(saveTokensCall).toHaveBeenCalledOnce();
    expect(result1).toEqual(fakeTokens.accessToken);
    expect(result2).toEqual(fakeTokens.accessToken);
    expect(result3).toEqual(fakeTokens.accessToken);
  });

  it('should not try to refresh when both tokens are valid and return true', () => {
    testBaseAuthService.fetchRefreshToken.mockReturnValue(of(fakeTokens));

    vi.useFakeTimers();
    vi.setSystemTime(DATE_BEFORE_BOTH_TOKENS_EXPIRES);

    let result: boolean | undefined;
    testBaseAuthService.validateTokens().subscribe(value => result = value);

    expect(testBaseAuthService.fetchRefreshToken).not.toHaveBeenCalled();
    expect(result).toEqual(true);

    vi.useRealTimers();
  });

  it('should try to refresh when only the access token is expired and return true', () => {
    testBaseAuthService.fetchRefreshToken.mockReturnValue(of(fakeTokens));

    vi.useFakeTimers();
    vi.setSystemTime(DATE_WHEN_ACCESS_TOKEN_EXPIRES);

    let result: boolean | undefined;
    testBaseAuthService.validateTokens().subscribe(value => result = value);

    expect(testBaseAuthService.fetchRefreshToken).toHaveBeenCalled();
    expect(result).toEqual(true);

    vi.useRealTimers();
  });

  it('should not try to refresh when both tokens are expired and return false', () => {
    testBaseAuthService.fetchRefreshToken.mockReturnValue(of(fakeTokens));

    vi.useFakeTimers();
    vi.setSystemTime(DATE_AFTER_BOTH_TOKENS_EXPIRES);

    let result: boolean | undefined;
    testBaseAuthService.validateTokens().subscribe(value => result = value);

    expect(testBaseAuthService.fetchRefreshToken).not.toHaveBeenCalled();
    expect(result).toEqual(false);

    vi.useRealTimers();
  });
});
