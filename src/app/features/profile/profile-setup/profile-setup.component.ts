import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile-setup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile-setup.component.html',
  styleUrl: './profile-setup.component.css'
})
export class ProfileSetupComponent {
  submitted = false;

  profileForm = new FormGroup({
    fullName: new FormControl('', [Validators.required, Validators.minLength(2)]),
    university: new FormControl('', [Validators.required]),
    course: new FormControl('', [Validators.required]),
    goals: new FormControl('', [Validators.required]),
    timezone: new FormControl('', [Validators.required]),
    availability: new FormControl('', [Validators.required])
  });

  constructor(private router: Router) {}

  get f() {
    return this.profileForm.controls;
  }

  save(): void {
    this.submitted = true;
    if (this.profileForm.invalid) return;

    localStorage.setItem('sc_profile', JSON.stringify(this.profileForm.value));
    this.router.navigateByUrl('/app/dashboard');
  }
}
