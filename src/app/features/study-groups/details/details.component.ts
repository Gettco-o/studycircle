import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { StudyGroup, StudyGroupsStore } from '../study-groups.store';

@Component({
  selector: 'app-study-group-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './details.component.html',
  styleUrl: './details.component.css'
})
export class DetailsComponent implements OnInit {
  group: StudyGroup | null = null;
  recommendationScore = 0;
  joined = false;
  joining = false;
  loading = true;
  error: string | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly groupsStore: StudyGroupsStore,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.loadGroup();
  }

  private async loadGroup(): Promise<void> {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) {
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const found = await this.groupsStore.getGroupById(groupId);
      if (!found) {
        this.group = null;
        return;
      }

      this.group = found;
      this.recommendationScore = await this.groupsStore.getRecommendationScore(found);
      this.joined = await this.groupsStore.isJoined(groupId);
    } catch {
      this.error = 'Unable to load this group.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  async join(): Promise<void> {
    if (!this.group || this.joining) {
      return;
    }

    this.joining = true;

    try {
      await this.groupsStore.joinGroup(this.group.id);
      this.joined = true;
      this.group = { ...this.group, role: 'member' };
    } finally {
      this.joining = false;
      this.changeDetector.markForCheck();
    }
  }

  isJoined(): boolean {
    return this.joined;
  }
}
