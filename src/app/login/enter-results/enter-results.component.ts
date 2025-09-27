  import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
  import { ActivatedRoute, Router, RouterModule } from '@angular/router';
  import { ServerService } from '../server.service';
  import { CommonModule, formatDate } from '@angular/common';
  import jsPDF from 'jspdf';
  import html2canvas from 'html2canvas';
  import { Ireportdata } from '../ireportdata';
import { FormsModule } from '@angular/forms';
import { Itest } from '../itest';

@Component({
  selector: 'app-enter-results',
  imports: [CommonModule,FormsModule,RouterModule],
  templateUrl: './enter-results.component.html',
  styleUrl: './enter-results.component.css'
})
export class EnterResultsComponent {

   reportdata: Ireportdata[] = [];
    tests: Itest[]=[];
    report: any = null;
    doctorName = '';
    doctorComments = '';
    currentDate = formatDate(new Date(), 'dd-MM-yyyy', 'en-US');

    constructor(
      private route: ActivatedRoute,
      private router: Router,
      private serverService: ServerService,
      private cdRef: ChangeDetectorRef
    ) {}

    ngOnInit(): void {
      const reportId = this.route.snapshot.paramMap.get('id');
      console.log('🔍 ngOnInit - Report ID from route:', reportId);

      if (reportId) {
        this.loadReportData(reportId);
      } else {
        console.warn('⚠️ No reportId found in route!');
      }
    }

   loadReportData(reportId: string): void {
  this.serverService.getReportById(reportId).subscribe({
    next: (data: any) => {
      this.report = data;
      console.log('✅ Report loaded:', this.report);

      // 🔥 Call separate API to get tests from DB
      this.serverService.getReportTests(Number(reportId)).subscribe({
        next: (tests: any[]) => {
          console.log('📦 Tests fetched from DB:', tests);

          if (tests.length > 0) {
        this.report.tests = tests.map(t => ({
  testName: t.testName || t.test_name,
  result: t.result || '',
  notes: t.notes || '',
  unit: t.units || t.unit || '-',              // ✅ Fallback to both keys
  range: t.normalRange || t.normal_range || '-' // ✅ Fallback to both keys
}));

          } else if (typeof this.report.testName === 'string') {
            // fallback: parse testName JSON
            const parsedTests = JSON.parse(this.report.testName);
            this.report.tests = parsedTests.map((t: any) => ({
              testName: t.testName,
              result: '',
              notes: '',
              unit: '-',
              range: '-'
            }));
          } else {
            this.report.tests = [];
          }
        },
        error: err => {
          console.error('❌ Error fetching tests:', err);
          this.report.tests = [];
        }
      });
    },
    error: (err) => {
      console.error('❌ Failed to load report:', err);
      window.alert('Failed to load report data!');
    }
  });
}


  saveResults(): void {
  const updatedTests = this.report.tests.map((t: Itest) => ({
      testName: t.testName,
      result: t.result,
      notes: t.notes,
      unit: t.unit,
      normal_range: t.range
    }));

    this.serverService.updateReportTests(this.report.id, updatedTests).subscribe({
      next: () => {
        window.alert('✅ Test results saved successfully!');
        this.router.navigate(['/view-reports']);
      },
      error: err => {
        console.error('❌ Error saving test results:', err);
        window.alert('Failed to save test results.');
      }
    });
  }


    downloadPDF(): void {
      console.log('📥 Downloading report as PDF');
      const reportElement: HTMLElement | null = document.querySelector('.report-container');

      if (!reportElement) {
        console.warn('⚠️ Report content not found in DOM!');
        window.alert('Report content not found!');
        return;
      }

      html2canvas(reportElement).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');

        const pdfWidth = 210;
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
        pdf.save(`Patient_Report_${this.report?.patientId}.pdf`);
        console.log('✅ PDF downloaded successfully');
      }).catch((err) => {
        console.error('❌ PDF generation failed:', err);
        window.alert('Failed to generate PDF.');
      });
    }
}
