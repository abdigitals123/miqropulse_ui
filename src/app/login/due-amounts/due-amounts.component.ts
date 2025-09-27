import { Component } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { ServerService } from '../server.service';
import { CommonModule, DatePipe } from '@angular/common';
@Component({
  selector: 'app-due-amounts',
  standalone: true,
  imports: [CommonModule,DatePipe,RouterModule],
  templateUrl: './due-amounts.component.html',
  styleUrl: './due-amounts.component.css'
})
export class DueAmountsComponent {
  dueReports: any[] = [];
  loading = true;

  constructor(private serverService: ServerService, private router: Router) {}

  ngOnInit(): void {
    this.loadDueReports();

    // ✅ Reload when navigating back to this component
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd && event.url.includes('due-amounts')) {
        this.loadDueReports();
      }
    });
  }

loadDueReports() {
  this.serverService.getDueReports().subscribe({
    next: (data) => {
      console.log('✅ Due Reports from API:', data);
      this.dueReports = data.reverse();
      this.loading = false;
    },
    error: (err) => {
      console.error('Error loading due reports', err);
      this.loading = false;
    }
  });
}

getTotalDue(): number {
  return this.dueReports.reduce((sum, r) => sum + parseFloat(r.amountDue || 0), 0);
}

  markAsPaid(patientId: string) {
    if (!confirm('Are you sure the payment is cleared?')) return;

    this.serverService.clearDue(patientId).subscribe({
      next: () => {
        alert('✅ Payment marked as paid.');
        this.loadDueReports(); // Reload table
      },
      error: (err) => {
        console.error('Error clearing due', err);
        alert('❌ Failed to update payment.');
      }
    });
  }
}
