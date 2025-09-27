import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  standalone: true, // ✅ Standalone component
  imports: [CommonModule, RouterModule], // ✅ Import RouterModule to use routerLink
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'] // ✅ Fixed plural
})
export class DashboardComponent {
  isActive = false;

  constructor(private router: Router) {}

  navigateToAddReport() {
    console.log('Navigating to add report...');
    this.router.navigate(['/add-report']);
  }

  navigateToViewReports() {
    console.log('Navigating to view reports...');
    this.router.navigate(['/view-reports']);
  }

  navigateToStatistics() {
    console.log('Navigating to Lab Statistics...');
    this.router.navigate(['/statistics']);
  }

  navigateToSettings() {
    console.log('Settings clicked - coming soon!');
    this.router.navigate(['/dueamount']);
  }
}
