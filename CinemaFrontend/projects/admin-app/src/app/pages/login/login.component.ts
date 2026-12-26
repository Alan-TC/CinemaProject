import { ButtonComponent, InputComponent } from 'shared-lib/forms';
import { LogoComponent } from 'shared-lib/ui';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/services/auth.service';
import { createReturnUrlNavigator } from 'shared-lib/auth';

@Component({
  imports: [ ButtonComponent, LogoComponent, InputComponent, ReactiveFormsModule ],
  selector: 'adm-login',
  styleUrl: './login.component.scss',
  templateUrl: './login.component.html',
})
export class LoginComponent {
  loginForm: FormGroup = new FormGroup({
    email: new FormControl('',
      [Validators.required,
      Validators.email]),
    password: new FormControl('',
      [Validators.required]
    )
  });

  private readonly _authService = inject(AuthService);
  private readonly navigateReturnUrl = createReturnUrlNavigator();

  onLogin() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this._authService.login(this.loginForm.value.email, this.loginForm.value.password)
      .subscribe({
        next: (_) => {
          this.navigateReturnUrl();
        },
        error: (error) => {
          if(error.status === 401) {
            this.loginForm.setErrors({ invalidCredentials: true });
          } else {
            this.loginForm.setErrors({ unknownError: true });
          }
        }
      })
  }

  hasInvalidEmailError() {
    return this.loginForm.get('email')?.touched && this.loginForm.get('email')?.hasError('email');
  }

  hasRequiredEmailError() {
    return this.loginForm.get('email')?.touched && this.loginForm.get('email')?.hasError('required');
  }

  hasRequiredPasswordError() {
    return this.loginForm.get('password')?.touched && this.loginForm.get('password')?.hasError('required');
  }
}
