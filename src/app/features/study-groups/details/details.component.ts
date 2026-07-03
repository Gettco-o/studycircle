import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { StudyGroup, StudyGroupsStore } from '../study-groups.store';

@Component({
  selector: 'app-study-group-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './details.component.html',
  styleUrl: './details.component.css'
})
export class DetailsComponent {
  group: StudyGroup | null = null;
  recommendationScore = 0;
  joined = false;
  joining = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly groupsStore: StudyGroupsStore
  ) {
    void this.loadGroup();
  }

  private async loadGroup(): Promise<void> {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) {
      return;
    }

    const found = await this.groupsStore.getGroupById(groupId);
    if (!found) {
      return;
    }

    this.group = found;
    this.recommendationScore = await this.groupsStore.getRecommendationScore(found);
    this.joined = await this.groupsStore.isJoined(groupId);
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
    }
  }

  isJoined(): boolean {
    return this.joined;
  }
}
