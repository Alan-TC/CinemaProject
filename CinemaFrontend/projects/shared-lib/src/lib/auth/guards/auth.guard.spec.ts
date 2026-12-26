import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from "@angular/router";
import { firstValueFrom, Observable, of } from "rxjs";
import { authGuard, BaseJwtAuthService } from "shared-lib/auth";
import { Mocked } from "vitest";

const FAKE_ROUTE = {} as ActivatedRouteSnapshot;
const FAKE_STATE = { url: '/fake-url' } as RouterStateSnapshot;
const FAKE_LOGIN_PAGE_URL = '/login';

describe('AuthGuard', () => {
    let authService: Mocked<Pick<BaseJwtAuthService, 'validateTokens' | 'getLoginPageRedirectUrl'>>;
    let router: Router;

    beforeEach(() => {
        authService = {
            validateTokens: vi.fn(),
            getLoginPageRedirectUrl: vi.fn()
        }

        TestBed.configureTestingModule({
            providers: [
                { provide: BaseJwtAuthService, useValue: authService }
            ]
        });

        router = TestBed.inject(Router);
    });

    it('should return true when user is authenticated', () => {
        authService.validateTokens.mockReturnValue(of(true));

        const result = TestBed.runInInjectionContext(() => authGuard(FAKE_ROUTE, FAKE_STATE));

        expect(result).toBeTruthy();
    });

    it('should return to loginPageUrl when user is disconected', async () => {
        authService.validateTokens.mockReturnValue(of(false));
        authService.getLoginPageRedirectUrl.mockReturnValue(FAKE_LOGIN_PAGE_URL);

        const result$ = TestBed.runInInjectionContext(() => authGuard(FAKE_ROUTE, FAKE_STATE)) as Observable<boolean | UrlTree>;
        const result = await firstValueFrom(result$);

        expect(result instanceof UrlTree).toBeTruthy();
        const expectedUrl = `${FAKE_LOGIN_PAGE_URL}?returnUrl=${encodeURIComponent(FAKE_STATE.url)}`;
        expect(router.serializeUrl(result as UrlTree)).toBe(expectedUrl);
    });
});