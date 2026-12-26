import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from "@angular/router";
import { firstValueFrom, Observable, of } from "rxjs";
import { guestGuard, BaseJwtAuthService, guestGuardWith } from "shared-lib/auth";
import { Mocked } from "vitest";

const FAKE_ROUTE = {} as ActivatedRouteSnapshot;
const FAKE_STATE = { url: '/fake-url' } as RouterStateSnapshot;

describe('GuestGuard', () => {
    let authService: Mocked<Pick<BaseJwtAuthService, 'validateTokens'>>;
    let router: Router;

    beforeEach(() => {
        authService = {
            validateTokens: vi.fn()
        }

        TestBed.configureTestingModule({
            providers: [
                { provide: BaseJwtAuthService, useValue: authService }
            ]
        });

        router = TestBed.inject(Router);
    });

    it('should return true when user is authenticated', () => {
        authService.validateTokens.mockReturnValue(of(false));

        const result = TestBed.runInInjectionContext(() => guestGuard(FAKE_ROUTE, FAKE_STATE));

        expect(result).toBeTruthy();
    });

    it(`should return to "homeUrl" when user is authenticated factory`, async () => {
        authService.validateTokens.mockReturnValue(of(true));

        const guard = guestGuardWith("/test");
        const result$ = TestBed.runInInjectionContext(() => guard(FAKE_ROUTE, FAKE_STATE)) as Observable<boolean | UrlTree>;
        const result = await firstValueFrom(result$);

        expect(result instanceof UrlTree).toBeTruthy();
        const expectedUrl = `/test`;
        expect(router.serializeUrl(result as UrlTree)).toBe(expectedUrl);
    });


    it('should return to "/" when user is authenticated', async () => {
        authService.validateTokens.mockReturnValue(of(true));

        const result$ = TestBed.runInInjectionContext(() => guestGuard(FAKE_ROUTE, FAKE_STATE)) as Observable<boolean | UrlTree>;
        const result = await firstValueFrom(result$);

        expect(result instanceof UrlTree).toBeTruthy();
        const expectedUrl = '/';
        expect(router.serializeUrl(result as UrlTree)).toBe(expectedUrl);
    });
});