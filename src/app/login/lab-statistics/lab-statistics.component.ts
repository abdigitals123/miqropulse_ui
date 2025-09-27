import { Component, OnInit } from '@angular/core';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { ServerService } from '../server.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-lab-statistics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lab-statistics.component.html',
  styleUrl: './lab-statistics.component.css'
})
export class LabStatisticsComponent {
// ✅ Filters
  startDate: string = '';
  endDate: string = '';
  testType: string = '';

  // ✅ Summary Cards
  totalReports = 0;
  pendingTests = 0;
  completedToday = 0;
  activeTechnicians = 0;

  // ✅ Charts
  doughnutChartData: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  lineChartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  barChartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };

  // ✅ Chart Options
  doughnutChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    cutout: '65%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          boxWidth: 12,
          padding: 12,
          color: '#1e293b',
          font: { size: 13 }
        }
      },
      tooltip: { enabled: true }
    }
  };

  lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        labels: { color: '#334155' }
      },
      tooltip: { enabled: true }
    },
    scales: {
      x: {
        ticks: { color: '#64748b' },
        grid: { display: false }
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#64748b' },
        grid: { color: '#e2e8f0' }
      }
    }
  };

  barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: { color: 'rgba(0,0,0,0.1)' }
      },
      x: {
        grid: { display: false }
      }
    }
  };

  constructor(private server: ServerService) {}

  ngOnInit(): void {
    this.loadAllDashboardData();
  }

  // ✅ Apply Filters
  applyFilters() {
    console.log('Filters:', this.startDate, this.endDate, this.testType);
    this.loadAllDashboardData();
  }

  // ✅ Load all charts & stats
  loadAllDashboardData() {
    this.loadDoughnutChart();
    this.loadLineChart();
    this.loadBarChart();
    this.loadSummaryStats();
  }

  // ✅ Fetch Doughnut Chart
  loadDoughnutChart() {
  this.server.getDoughnutData().subscribe((res: { labels: string[], data: number[] }) => {
    this.doughnutChartData = {
      labels: res.labels,
      datasets: [{
        data: res.data,
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
        borderWidth: 0
      }]
    };
  });
}

loadLineChart() {
  this.server.getLineData().subscribe((res: { labels: string[], data: number[] }) => {
    this.lineChartData = {
      labels: res.labels,
      datasets: [{
        label: 'Tests Conducted',
        data: res.data,
        fill: true,
        tension: 0.4,
        backgroundColor: 'rgba(59,130,246,0.2)',
        borderColor: '#3b82f6',
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#ffffff',
        pointRadius: 5,
        pointHoverRadius: 8,
        borderWidth: 2
      }]
    };
  });
}

loadBarChart() {
  this.server.getBarData().subscribe((res: { labels: string[], data: number[] }) => {
    this.barChartData = {
      labels: res.labels,
      datasets: [{
        label: 'Performance Score',
        data: res.data,
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
        borderRadius: 8,
        borderSkipped: false
      }]
    };
  });
}

loadSummaryStats() {
  this.server.getAllReports().subscribe((reports: any[]) => {
    this.totalReports = reports.length;
    this.pendingTests = reports.filter((r: any) => r.status === 'pending').length;
    this.completedToday = reports.filter((r: any) => r.status === 'completed').length;
    this.activeTechnicians = 5;
  });
}
}
