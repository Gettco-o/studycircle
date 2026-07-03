import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { SignupComponent } from './features/auth/signup/signup.component';
import { ForgotPasswordComponent } from './features/auth/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './features/auth/reset-password/reset-password.component';
import { WelcomeComponent } from './features/onboarding/welcome/welcome.component';
import { InfoSelectionComponent } from './features/onboarding/info-selection/info-selection.component';
import { AppShellComponent } from './layouts/app-shell/app-shell.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProfileComponent } from './features/profile/profile/profile.component';
import { authGuard } from './core/guards/auth.guard';
import { DiscoveryComponent } from './features/study-groups/discovery/discovery.component';
import { DetailsComponent } from './features/study-groups/details/details.component';
import { ChatComponent } from './features/study-groups/chat/chat.component';
import { ChatListComponent } from './features/study-groups/chat-list/chat-list.component';
import { CalendarComponent } from './features/calendar/calendar.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'onboarding/welcome' },
  { path: 'auth/login', component: LoginComponent },
  { path: 'auth/signup', component: SignupComponent },
  { path: 'auth/forgot-password', component: ForgotPasswordComponent },
  { path: 'auth/reset-password', component: ResetPasswordComponent },
  { path: 'onboarding/welcome', component: WelcomeComponent },
  { path: 'onboarding/info-selection', component: InfoSelectionComponent },
  {
    path: 'app',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'study-groups', component: DiscoveryComponent },
      { path: 'study-groups/:id', component: DetailsComponent },
      { path: 'study-groups/:id/chat', component: ChatComponent },
      { path: 'chat', component: ChatListComponent },
      { path: 'calendar', component: CalendarComponent },
      { path: 'profile', component: ProfileComponent }
    ]
  },
  { path: '**', redirectTo: 'onboarding/welcome' }
];
