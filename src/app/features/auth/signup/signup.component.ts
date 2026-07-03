import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css'
})
export class SignupComponent {
  submitted = false;
  loading = false;
  errorMessage: string | null = null;
  signupForm;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private auth: AuthService
  ) {
    this.signupForm = this.fb.group(
      {
        fullName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', [Validators.required]]
      },
      { validators: this.passwordMatchValidator }
    );
  }

  get f() {
    return this.signupForm.controls;
  }

  passwordMatchValidator(group: any) {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  async onSubmit(): Promise<void> {
    this.submitted = true;
    this.errorMessage = null;

    if (this.signupForm.invalid) {
      return;
    }

    this.loading = true;

    try {
      const fullName = this.signupForm.value.fullName ?? '';
      const email = this.signupForm.value.email ?? '';
      const password = this.signupForm.value.password ?? '';

      await this.auth.signup(fullName, email, password);
      await this.router.navigateByUrl('/onboarding/info-selection');
    } catch {
      this.errorMessage = 'Unable to create account. This email may already be registered.';
    } finally {
      this.loading = false;
    }
  }
}
