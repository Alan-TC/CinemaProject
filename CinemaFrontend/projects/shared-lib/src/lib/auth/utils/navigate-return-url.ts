import { inject } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";

export function createReturnUrlNavigator() {
    const route = inject(ActivatedRoute);
    const router = inject(Router);

    return (fallbackUrl: string = '/') => {
        const rawUrl = route.snapshot.queryParamMap.get('returnUrl');
        const isSafeInternalUrl = rawUrl && rawUrl.startsWith('/') && !rawUrl.startsWith('//');
        
        router.navigateByUrl(isSafeInternalUrl ? rawUrl : fallbackUrl);
    }
}
