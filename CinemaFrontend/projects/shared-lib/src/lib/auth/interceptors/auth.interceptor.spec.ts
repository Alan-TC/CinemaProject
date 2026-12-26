import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Mocked } from "vitest";
import { BaseJwtAuthService } from "../services/base-jwt-auth-service";
import { TestBed } from "@angular/core/testing";
import { authInterceptor } from './auth.interceptor';
import { of } from "rxjs";
import { Router } from "@angular/router";

const FAKE_ACCESS_TOKEN: string = 'fake-access-token';
const NEW_FAKE_ACCESS_TOKEN: string = 'new-fake-access-token';
const FAKE_API_URL = '/fake-api';
const FAKE_REFRESH_URL = '/refresh';
const FAKE_LOGIN_URL = '/login';
const FAKE_LOGIN_PAGE_URL = '/login-page';
const AUTHORIZATION_HEADER = 'Authorization';
const ERROR_REQUEST_BODY = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
    let authService: Mocked<Pick<BaseJwtAuthService, 'getAccessToken' | 'getLoginPageRedirectUrl' | 'getLoginUrlFullPath' | 'getRefreshUrlFullPath' | 'tryToRefreshAccessToken'>>;
    let http: HttpClient;
    let httpTesting: HttpTestingController;
    let router: Router;

    function setupAuthService(
        accessToken: string | null = FAKE_ACCESS_TOKEN,
        refreshUrl = FAKE_REFRESH_URL,
        loginUrl = FAKE_LOGIN_URL) {

        authService.getAccessToken.mockReturnValue(accessToken);
        authService.tryToRefreshAccessToken.mockReturnValue(of(NEW_FAKE_ACCESS_TOKEN));
        authService.getRefreshUrlFullPath.mockReturnValue(refreshUrl);
        authService.getLoginUrlFullPath.mockReturnValue(loginUrl);
        authService.getLoginPageRedirectUrl.mockReturnValue(FAKE_LOGIN_PAGE_URL);
    }

    beforeEach(() => {
        authService = {
            getAccessToken: vi.fn(),
            getLoginPageRedirectUrl: vi.fn(),
            getLoginUrlFullPath: vi.fn(),
            getRefreshUrlFullPath: vi.fn(),
            tryToRefreshAccessToken: vi.fn()
        };

        TestBed.configureTestingModule({
            providers: [
                { provide: BaseJwtAuthService, useValue: authService },
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting()
            ]
        });

        http = TestBed.inject(HttpClient);
        httpTesting = TestBed.inject(HttpTestingController);
        router = TestBed.inject(Router);

        setupAuthService();
    });

    it('should add jwt access token when it is not empty', () => {
        http.get(FAKE_API_URL).subscribe();

        const req = httpTesting.expectOne(FAKE_API_URL);

        expect(req.request.headers.get(AUTHORIZATION_HEADER)).toBe(`Bearer ${FAKE_ACCESS_TOKEN}`);
        req.flush([]);
    });

    const jwtEmptyCases: Array<{ accessToken: string | null }> = [
        { accessToken: '' },
        { accessToken: null },
        { accessToken: '          ' }
    ];
    jwtEmptyCases.forEach(({ accessToken }) => {
        it(`should not add jwt access token when it is empty: "${accessToken}"`, () => {
            setupAuthService(accessToken);

            http.get(FAKE_API_URL).subscribe();

            const req = httpTesting.expectOne(FAKE_API_URL);

            expect(req.request.headers.has(AUTHORIZATION_HEADER)).toBeFalsy();
            req.flush([]);
        });
    });

    it(`should call refresh token when status code is 401 (Unauthorized)`, () => {
        let reqStatus: number | undefined;
        http.get(FAKE_API_URL).subscribe({
            next: () => reqStatus = 200
        });

        const req = httpTesting.expectOne(FAKE_API_URL);
        expect(req.request.headers.has(AUTHORIZATION_HEADER)).toBeTruthy();

        req.flush('error', ERROR_REQUEST_BODY);

        expect(authService.tryToRefreshAccessToken).toHaveBeenCalledOnce();

        const req2 = httpTesting.expectOne(FAKE_API_URL);
        expect(req2.request.headers.get(AUTHORIZATION_HEADER)).toBe(`Bearer ${NEW_FAKE_ACCESS_TOKEN}`);
        req2.flush({ ok: true });

        expect(reqStatus).toBe(200);
    });

    it(`should navigate to login when refresh token request status code is 401 (Unauthorized)`, () => {
        const navigateSpy = vi.spyOn(router, 'navigate');

        http.get(FAKE_API_URL).subscribe({
            error: () => undefined
        });

        const req = httpTesting.expectOne(FAKE_API_URL);
        expect(req.request.headers.has(AUTHORIZATION_HEADER)).toBeTruthy();

        req.flush('error', ERROR_REQUEST_BODY);

        expect(authService.tryToRefreshAccessToken).toHaveBeenCalledOnce();

        const req2 = httpTesting.expectOne(FAKE_API_URL);
        expect(req2.request.headers.get(AUTHORIZATION_HEADER)).toBe(`Bearer ${NEW_FAKE_ACCESS_TOKEN}`);
        req2.flush('error', ERROR_REQUEST_BODY);

        expect(navigateSpy).toHaveBeenCalledWith([FAKE_LOGIN_PAGE_URL], {"queryParams": {"returnUrl": "/"}});
    });
});