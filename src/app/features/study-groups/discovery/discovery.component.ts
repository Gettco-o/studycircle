import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StudyGroup, StudyGroupsStore } from '../study-groups.store';

@Component({
  selector: 'app-study-groups-discovery',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './discovery.component.html',
  styleUrl: './discovery.component.css'
})
export class DiscoveryComponent {
  searchTerm = '';
  activeCategory = 'All';
  groups: StudyGroup[] = [];
  joinedGroupIds = new Set<string>();
  recommendationScores = new Map<string, number>();

  readonly categories = ['All', 'Computer Science', 'Marketing', 'Visual Arts'];

  constructor(private readonly groupsStore: StudyGroupsStore) {
    void this.loadGroups();
  }

  private async loadGroups(): Promise<void> {
    const [groups, joined] = await Promise.all([
      this.groupsStore.getAllGroups(),
      this.groupsStore.getJoinedGroups()
    ]);

    this.groups = groups;
    this.joinedGroupIds = new Set(joined.map((group) => group.id));

    const scores = await Promise.all(
      groups.map(async (group) => ({
        id: group.id,
        score: await this.groupsStore.getRecommendationScore(group)
      }))
    );

    this.recommendationScores = new Map(scores.map((entry) => [entry.id, entry.score]));
  }

  setCategory(category: string): void {
    this.activeCategory = category;
  }

  async join(groupId: string): Promise<void> {
    await this.groupsStore.joinGroup(groupId);
    this.joinedGroupIds.add(groupId);
  }

  isJoined(groupId: string): boolean {
    return this.joinedGroupIds.has(groupId);
  }

  get filteredGroups(): StudyGroup[] {
    return this.groups
      .filter((group: StudyGroup) => {
        const search = this.searchTerm.trim().toLowerCase();
        const matchesSearch =
          search.length === 0 ||
          group.name.toLowerCase().includes(search) ||
          group.subject.toLowerCase().includes(search) ||
          group.chipPrimary.toLowerCase().includes(search) ||
          group.chipSecondary.toLowerCase().includes(search);

        const matchesCategory =
          this.activeCategory === 'All' || group.category === this.activeCategory;

        return matchesSearch && matchesCategory;
      })
      .sort(
        (a: StudyGroup, b: StudyGroup) =>
          (this.recommendationScores.get(b.id) ?? 0) - (this.recommendationScores.get(a.id) ?? 0)
      );
  }
}
