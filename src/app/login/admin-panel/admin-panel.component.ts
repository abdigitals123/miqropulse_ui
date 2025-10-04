import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

// NOTE: service is in the same folder → './', and class name is AdminserviceService
import { AdminserviceService, AdminSummary } from '../adminservice.service';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule, FormsModule],
  templateUrl: './admin-panel.component.html',
  styleUrls: ['./admin-panel.component.css'] // plural!
})
export class AdminPanelComponent implements OnInit {
  loading = signal(true);
  error = signal<string | null>(null);
  data = signal<AdminSummary | null>(null);
  users = signal<any[]>([]);

  constructor(private admin: AdminserviceService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.admin.summary().subscribe({
      next: (d: AdminSummary) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e: any) => {
        this.error.set(e?.error?.message ?? 'Failed to load');
        this.loading.set(false);
      }
    });

    this.admin.users().subscribe({
      next: (rows: any[]) => this.users.set(rows),
      error: () => {} // optional
    });
  }

  setRole(u: any, role: string): void {
    this.admin.updateUser(u.id, { role }).subscribe(() => {
      u.role = role;
    });
  }

  toggleActive(u: any): void {
    const to = u.is_active ? 0 : 1;
    this.admin.updateUser(u.id, { is_active: to }).subscribe(() => {
      u.is_active = to;
    });
  }
}
