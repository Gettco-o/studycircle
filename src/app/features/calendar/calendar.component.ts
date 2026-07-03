import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SessionsStore, StudySession } from '../sessions/sessions.store';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.css'
})
export class CalendarComponent implements OnInit {
  sessions: StudySession[] = [];
  sessionsLoading = true;
  sessionsError: string | null = null;

  constructor(
    private readonly sessionsStore: SessionsStore,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.loadSessions();
  }

  private async loadSessions(): Promise<void> {
    this.sessionsLoading = true;
    this.sessionsError = null;
    try {
      this.sessions = await this.sessionsStore.getTodayTimelineSessions();
    } catch {
      this.sessionsError = 'Unable to load today sessions.';
    } finally {
      this.sessionsLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  formatTimeLabel(iso: string): string {
    return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  formatRange(session: StudySession): string {
    return `${this.formatTimeLabel(session.startAt)} - ${this.formatTimeLabel(session.endAt)}`;
  }

  typeLabel(session: StudySession): string {
    if (session.type === 'in_person') return 'In-Person';
    if (session.type === 'virtual') return 'Virtual';
    return 'Solo Study';
  }

  typeBadgeClass(session: StudySession): string {
    if (session.type === 'in_person') return 'bg-purple-50 text-purple-600';
    if (session.type === 'virtual') return 'bg-blue-50 text-[#005cb2]';
    return 'bg-gray-100 text-gray-500';
  }
}
