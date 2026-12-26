import { Component } from '@angular/core';
import { createReturnUrlNavigator } from './navigate-return-url';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

@Component({
    template: '<h1> TestCreateReturnUrlNavigator </h1>',
})
class TestCreateReturnUrlNavigator {
    returnUrlNavigateFunction = createReturnUrlNavigator();
}

describe('createReturnUrlNavigator', () => {
    let component: TestCreateReturnUrlNavigator;
    let fixture: ComponentFixture<TestCreateReturnUrlNavigator>;
    let router: Router;
    let harness: RouterTestingHarness;
    let navigateFunction: (fallbackUrl?: string) => void;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [provideRouter([{ path: 'test', component: TestCreateReturnUrlNavigator }])]
        });
        fixture = TestBed.createComponent(TestCreateReturnUrlNavigator);
        component = fixture.componentInstance;

        harness = await RouterTestingHarness.create();
        router = TestBed.inject(Router);

        navigateFunction = component.returnUrlNavigateFunction;
    });

    it('should create an function with one string argument type', () => {
        expectTypeOf(navigateFunction).toBeFunction();
        expectTypeOf(navigateFunction).parameters.toEqualTypeOf<[string?]>();
    });

    const invalidUrlCases: Array<{ returnUrl: string, fallback: string }> = [
        { returnUrl: 'https://test.com/', fallback: '/' },
        { returnUrl: 'https://test.com/', fallback: 'outraUrl' },
        { returnUrl: 'erro', fallback: 'outraUrl2' }
    ];

    invalidUrlCases.forEach(({ returnUrl, fallback }) => {
        it(`should use "${fallback}" because "${returnUrl}" is invalid`, async () => {
            await harness.navigateByUrl(`/test?returnUrl=${returnUrl}`);

            const navigate = vi.spyOn(router, 'navigateByUrl');

            navigateFunction(fallback);

            expect(navigate).toHaveBeenCalledWith(fallback);
        });
    });

    it('should not use the fallbackUrl when the returnUrl is valid', async () => {
        await harness.navigateByUrl("/test?returnUrl=/carro");

        const navigate = vi.spyOn(router, 'navigateByUrl');

        navigateFunction('/test');

        expect(navigate).toHaveBeenCalledWith('/carro');
    });
});
