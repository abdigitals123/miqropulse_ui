import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ServerService } from '../server.service';
import { Subscription, interval } from 'rxjs';
import { Itest } from '../itest';

@Component({
  selector: 'app-sampletracking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sampletracking.component.html',
  styleUrl: './sampletracking.component.css'
})
export class SampletrackingComponent implements OnInit, OnDestroy {
  patientId: string = '';
  tests: Itest[] = [];
  patientInfo: any = null;
  loading: boolean = false;
  autoRefreshSub!: Subscription;

  constructor(private serverService: ServerService) {}

  ngOnInit() {}

  searchPatient() {
    if (!this.patientId.trim()) {
      alert('Please enter a Patient ID.');
      return;
    }

    this.fetchPatientData();

    if (this.autoRefreshSub) this.autoRefreshSub.unsubscribe();
    this.autoRefreshSub = interval(10000).subscribe(() => {
      this.fetchPatientData();
    });
  }

  fetchPatientData() {
    this.loading = true;

    this.serverService.getReportByPatientId(this.patientId).subscribe({
      next: (report: any) => {
        this.patientInfo = report;
        if (report && report.id) {
          this.serverService.getReportTests(report.id).subscribe({
            next: (tests: Itest[]) => {
              this.tests = tests;
              this.loading = false;
            },
            error: (err) => {
              console.error(err);
              this.loading = false;
            }
          });
        } else {
          this.tests = [];
          this.loading = false;
        }
      },
      error: (err) => {
        console.error(err);
        alert('Patient not found.');
        this.loading = false;
      }
    });
  }

  ngOnDestroy() {
    if (this.autoRefreshSub) {
      this.autoRefreshSub.unsubscribe();
    }
  }
}
