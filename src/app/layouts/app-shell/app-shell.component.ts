import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';
import { Profile } from '../../core/models';

@Component({
  selector: 'app-app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css'
})
export class AppShellComponent implements OnInit {
  currentYear = new Date().getFullYear();
  profile: Profile | null = null;

  constructor(
    private readonly changeDetector: ChangeDetectorRef,
    private readonly auth: AuthService,
    private readonly profileService: ProfileService
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      this.profile = await this.profileService.getProfile();
    } catch {
      this.profile = null;
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  logout(): void {
    this.auth.logout();
    this.profileService.clearCache();
    window.location.href = '/auth/login';
  }
}
