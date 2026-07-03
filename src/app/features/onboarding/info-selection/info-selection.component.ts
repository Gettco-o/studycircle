import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';

type OnboardingField =
  | 'fullName'
  | 'email'
  | 'university'
  | 'course'
  | 'academicLevel'
  | 'goals'
  | 'interests'
  | 'preferredStudyMode'
  | 'preferredStudyTimes'
  | 'learningStyle'
  | 'bio'
  | 'avatarUrl';

@Component({
  selector: 'app-onboarding-info-selection',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './info-selection.component.html',
  styleUrl: './info-selection.component.css'
})
export class InfoSelectionComponent implements OnInit {
  readonly totalSteps = 3;
  currentStep = 1;
  stepSubmitted = false;
  submitting = false;
  submitError: string | null = null;

  subjectOptions: string[] = [
    'CS101',
    'Data Structures',
    'Calculus',
    'Algorithms',
    'Mathematics',
    'Programming',
    'Machine Learning',
    'UI/UX Design'
  ];

  universityOptions: string[] = [];

  private readonly stepFieldMap: Record<number, OnboardingField[]> = {
    1: ['university', 'course'],
    2: ['fullName', 'email', 'academicLevel', 'goals', 'interests'],
    3: ['preferredStudyMode', 'preferredStudyTimes', 'learningStyle', 'bio']
  };

  private readonly stepCopy: Record<number, { title: string; description: string }> = {
    1: {
      title: 'Where are you studying?',
      description: 'Connect with your peers by selecting your university and course.'
    },
    2: {
      title: 'Tell us about yourself',
      description: 'Share a few details so we can personalize your StudyCircle experience.'
    },
    3: {
      title: 'How do you like to study?',
      description: 'Set your learning preferences to find the right study circle.'
    }
  };

  onboardingForm = new FormGroup({
    fullName: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    university: new FormControl('', [Validators.required]),
    course: new FormControl('', [Validators.required]),
    academicLevel: new FormControl('', [Validators.required]),
    goals: new FormControl('', [Validators.required]),
    interests: new FormControl<string[]>([], [Validators.required, Validators.minLength(1)]),
    preferredStudyMode: new FormControl('', [Validators.required]),
    preferredStudyTimes: new FormControl('', [Validators.required]),
    learningStyle: new FormControl('', [Validators.required]),
    bio: new FormControl('', [Validators.required, Validators.minLength(10)]),
    avatarUrl: new FormControl('')
  });

  constructor(
    private router: Router,
    private auth: AuthService,
    private profileService: ProfileService
  ) {}

  async ngOnInit(): Promise<void> {
    if (!this.auth.isAuthenticated() && !this.auth.isPendingOnboarding()) {
      await this.router.navigateByUrl('/auth/signup');
      return;
    }

    if (this.auth.isAuthenticated()) {
      const existingProfile = await this.profileService.getProfile();
      if (existingProfile) {
        await this.router.navigateByUrl('/app/dashboard');
        return;
      }
    }

    const user = this.auth.getActiveUser();
    if (user) {
      this.onboardingForm.patchValue({
        fullName: user.fullName,
        email: user.email
      });
    }

    try {
      const universities = await this.profileService.getUniversities();
      this.universityOptions = universities.map((university) => university.name);
    } catch {
      this.universityOptions = [
        'University of Lagos',
        'Covenant University',
        'Obafemi Awolowo University'
      ];
    }
  }

  get f() {
    return this.onboardingForm.controls;
  }

  get progressWidth(): string {
    return `${(this.currentStep / this.totalSteps) * 100}%`;
  }

  get stepTitle(): string {
    return this.stepCopy[this.currentStep].title;
  }

  get stepDescription(): string {
    return this.stepCopy[this.currentStep].description;
  }

  get filteredUniversities(): string[] {
    const query = (this.f.university.value ?? '').trim().toLowerCase();
    if (!query) {
      return this.universityOptions;
    }

    return this.universityOptions.filter((university) =>
      university.toLowerCase().includes(query)
    );
  }

  get inputClass(): string {
    return 'w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-[0.95rem] font-medium text-gray-800 placeholder-gray-300 transition-all focus:border-[#005cb2] focus:outline-none focus:ring-2 focus:ring-blue-100';
  }

  get selectClass(): string {
    return 'w-full appearance-none rounded-2xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-[0.95rem] font-medium text-gray-800 transition-all focus:border-[#005cb2] focus:outline-none focus:ring-2 focus:ring-blue-100';
  }

  onBack(): void {
    if (this.currentStep > 1) {
      this.currentStep -= 1;
      this.stepSubmitted = false;
      return;
    }

    this.router.navigateByUrl('/onboarding/welcome');
  }

  onNext(): void {
    this.stepSubmitted = true;
    const fields = this.stepFieldMap[this.currentStep];

    fields.forEach((field) => this.f[field].markAsTouched());

    if (!this.isStepValid(this.currentStep)) {
      return;
    }

    if (this.currentStep < this.totalSteps) {
      this.currentStep += 1;
      this.stepSubmitted = false;
    }
  }

  async onSubmit(): Promise<void> {
    this.stepSubmitted = true;
    this.submitError = null;

    const fields = this.stepFieldMap[this.currentStep];
    fields.forEach((field) => this.f[field].markAsTouched());

    if (!this.isStepValid(this.currentStep) || this.onboardingForm.invalid) {
      return;
    }

    this.submitting = true;

    try {
      const value = this.onboardingForm.getRawValue();
      await this.profileService.createProfile({
        university: value.university ?? '',
        course: value.course ?? '',
        academicLevel: value.academicLevel ?? '',
        goals: value.goals ?? '',
        interests: value.interests ?? [],
        preferredStudyMode: value.preferredStudyMode ?? '',
        preferredStudyTimes: value.preferredStudyTimes ?? '',
        learningStyle: value.learningStyle ?? '',
        bio: value.bio ?? '',
        avatarUrl: value.avatarUrl ?? ''
      });

      this.auth.completePendingOnboarding();
      await this.router.navigateByUrl('/app/dashboard');
    } catch {
      this.submitError = 'Unable to save your profile. Make sure the API server is running.';
    } finally {
      this.submitting = false;
    }
  }

  onFormSubmit(): void {
    if (this.currentStep < this.totalSteps) {
      this.onNext();
      return;
    }

    void this.onSubmit();
  }

  selectUniversity(value: string): void {
    this.onboardingForm.patchValue({ university: value });
    this.f.university.markAsTouched();
  }

  onInterestToggle(subject: string, checked: boolean): void {
    const selected = [...(this.onboardingForm.value.interests ?? [])];
    const exists = selected.includes(subject);

    if (checked && !exists) {
      selected.push(subject);
    }

    if (!checked && exists) {
      const index = selected.indexOf(subject);
      selected.splice(index, 1);
    }

    this.onboardingForm.patchValue({ interests: selected });
    this.onboardingForm.controls.interests.updateValueAndValidity();
  }

  isInterestSelected(subject: string): boolean {
    return (this.onboardingForm.value.interests ?? []).includes(subject);
  }

  showError(field: OnboardingField): boolean {
    if (!this.stepSubmitted) {
      return false;
    }

    return this.f[field].invalid;
  }

  private isStepValid(step: number): boolean {
    return this.stepFieldMap[step].every((field) => this.f[field].valid);
  }
}
