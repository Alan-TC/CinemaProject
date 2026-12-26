import { jwtDecode } from "jwt-decode";
import { catchError, finalize, map, Observable, of, shareReplay, tap } from "rxjs";
import { IAuthJwtTokens } from "../models/auth-jwt-tokens";

export abstract class BaseJwtAuthService {
    private readonly ACCESS_TOKEN_KEY = 'access_token_key';
    private readonly REFRESH_TOKEN_KEY = 'refresh_token_key';
    
    private refreshToken$: Observable<string> | null = null;

    protected abstract fetchRefreshToken(tokens: IAuthJwtTokens): Observable<IAuthJwtTokens>;
    abstract getRefreshUrlFullPath(): string;
    abstract getLoginUrlFullPath(): string;
    abstract getLoginPageRedirectUrl(): string;

    getAccessToken(): string | null {
        const accessToken = localStorage.getItem(this.ACCESS_TOKEN_KEY);
        return accessToken;
    }

    tryToRefreshAccessToken(): Observable<string> {
        if(!this.refreshToken$) {
            this.refreshToken$ = this.fetchRefreshToken(this.getTokens()).pipe(
                tap((tokens) => this.saveTokens(tokens)),
                map((tokens) => tokens.accessToken),
                finalize(() => {
                    this.refreshToken$ = null;
                }),
                shareReplay(1)
            );
        }

        return this.refreshToken$;
    }

    logout() {
        localStorage.removeItem(this.ACCESS_TOKEN_KEY);
        localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    }

    validateTokens(): Observable<boolean> {
        const tokens = this.getTokens();

        if (tokens.accessToken && !this.isTokenExpired(tokens.accessToken)) {
            return of(true);
        }

        const refreshToken = localStorage.getItem(this.REFRESH_TOKEN_KEY);
        if (!refreshToken || this.isTokenExpired(refreshToken)) {
            return of(false);
        }

        return this.tryToRefreshAccessToken().pipe(
                map((_) => {
                    return true;
                }),
                catchError(() => of(false))
            )
    }
    
    protected saveTokens(tokens: IAuthJwtTokens) {
        localStorage.setItem(this.ACCESS_TOKEN_KEY, tokens.accessToken);
        localStorage.setItem(this.REFRESH_TOKEN_KEY, tokens.refreshToken);
    }

    private getTokens(): IAuthJwtTokens {
        const accessToken = localStorage.getItem(this.ACCESS_TOKEN_KEY);
        const refreshToken = localStorage.getItem(this.REFRESH_TOKEN_KEY);

        return {accessToken: accessToken ?? '', refreshToken: refreshToken ?? ''};
    }

    private isTokenExpired(token: string): boolean {
        try {
        const { exp } = jwtDecode<{ exp?: number }>(token);

        return !exp || exp < Date.now() / 1000;
        } catch {
        return true;
        }
    }
}
