import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserStats } from '../models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly baseUrl = environment.apiUrl;

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {}

  async getUserStats(): Promise<UserStats | null> {
    const userId = this.auth.getActiveUserId();
    if (!userId) {
      return null;
    }

    const stats = await firstValueFrom(
      this.http.get<UserStats[]>(`${this.baseUrl}/userStats`, { params: { userId } })
    );

    return stats[0] ?? null;
  }
}
