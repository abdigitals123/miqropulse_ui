import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ServerService } from '../server.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-view-reports',
  imports: [CommonModule,FormsModule,RouterModule],
  templateUrl: './view-reports.component.html',
  styleUrl: './view-reports.component.css'
})
export class ViewReportsComponent {
 reports: any[] = [];
  loading = false;

  constructor(private serverService: ServerService, private router: Router) {}

  ngOnInit(): void {
    this.fetchReports();
  }

  fetchReports(): void {
  this.loading = true;
  this.serverService.getAllReports().subscribe({
    next: (data) => {
      console.log('📦 Raw reports:', data);

this.reports = data.map(report => {
  let parsedTests;

  try {
    parsedTests = typeof report.testName === 'string' ? JSON.parse(report.testName) : report.testName;
    if (Array.isArray(parsedTests)) {
      parsedTests = parsedTests.map((t: any) => t.testName).join(', ');
    }
  } catch {
    parsedTests = report.testName;
  }

  return {
    ...report,
    test_name: parsedTests,
    totalVisits: report.totalVisits || 1,  // ✅ Added
    discountApplied: report.discountApplied || false, // ✅ Added
    discountPercent: report.discountPercent || 0      // ✅ Added
  };
});


      // ✅ Log a sample report to see the field name
      console.log('✅ First mapped report:', this.reports[0]);

      // ✅ Sort using the correct field!
     this.reports.sort((a, b) => {
  const fieldA = a.createdAt || a.date || a.reportDate || a.created_at || a.createdDate || 0;
  const fieldB = b.createdAt || b.date || b.reportDate || b.created_at || b.createdDate || 0;

  console.log('Sorting:', fieldA, fieldB); // ✅ Debug

  const dateA = new Date(fieldA).getTime();
  const dateB = new Date(fieldB).getTime();
  return dateB - dateA; // Latest first
});


      this.loading = false;
    },
    error: (err) => {
      console.error('❌ Failed to fetch reports:', err);
      this.loading = false;
      alert('Failed to load reports. Please try again later.');
    }
  });
}


  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN'); // dd/MM/yyyy
  }

  formatTime(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-IN'); // HH:mm:ss
  }

  getPatientName(report: any): string {
    return report.patientName || 'Unknown';
  }

  enterResults(reportId: number): void {
    console.log('📝 Enter results for report ID:', reportId);
    this.router.navigate(['/enter-results', reportId]);
  }

  viewReport(reportId: number): void {
    console.log('👁️ View report for report ID:', reportId);
    this.router.navigate(['/view-testreports', reportId]);
  }

  searchText = '';
  fromDate: string = '';
toDate: string = '';

filteredReports() {
  let filtered = this.reports;

  // ✅ Date Filter
  if (this.fromDate || this.toDate) {
    const from = this.fromDate ? new Date(this.fromDate) : null;
    const to = this.toDate ? new Date(this.toDate) : null;

    if (to) {
      // ✅ Include entire "to" day by setting 23:59:59
      to.setHours(23, 59, 59, 999);
    }

    filtered = filtered.filter(report => {
      const reportDate = new Date(
        report.createdAt || report.date || report.reportDate || report.created_at || report.createdDate
      );

      if (from && to) {
        return reportDate >= from && reportDate <= to;
      } else if (from) {
        return reportDate >= from;
      } else if (to) {
        return reportDate <= to;
      }
      return true;
    });
  }

  // ✅ Search Filter
  if (this.searchText) {
    const text = this.searchText.toLowerCase();
    filtered = filtered.filter(report =>
      report.patientName?.toLowerCase().includes(text) ||
      report.patientId?.toString().toLowerCase().includes(text) ||
      report.contactNumber?.toString().toLowerCase().includes(text)
    );
  }

  return filtered;
}



// ✅ Trigger when dates change
applyDateFilter() {
  console.log('📅 Filtering reports between:', this.fromDate, 'and', this.toDate);
  this.fetchReports();
}
}
