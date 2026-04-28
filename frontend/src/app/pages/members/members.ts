import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Member {
  id: number;
  name: string;
  origin: string;
  avatar: string;
}

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './members.html',
  styleUrl: './members.scss'
})
export class MembersComponent implements OnInit {

  members: Member[] = [];
  page = 1;
  pageSize = 12;
  isLoading = false;

  ngOnInit() {
    this.loadMore();
  }

  loadMore() {
    if (this.isLoading) return;
    this.isLoading = true;

    setTimeout(() => {
      const novos = this.getMockMembers(this.page, this.pageSize);
      this.members = [...this.members, ...novos];
      this.page++;
      this.isLoading = false;
    }, 800);
  }

  private getMockMembers(page: number, size: number): Member[] {
    const start = (page - 1) * size + 1;
    return Array.from({ length: size }, (_, i) => ({
      id: start + i,
      name: `Membro ${start + i}`,
      origin: 'Vêneto, Itália',
      avatar: `https://i.pravatar.cc/150?img=${(start + i) % 70}`
    }));
  }
}