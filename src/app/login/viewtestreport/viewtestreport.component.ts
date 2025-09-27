import { Component } from '@angular/core';
import { ServerService } from '../server.service';
import { ActivatedRoute } from '@angular/router';
import { CommonModule, formatDate } from '@angular/common';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Ireportdata } from '../ireportdata';
import { FormsModule } from '@angular/forms';
import { Itest } from '../itest';
@Component({
  selector: 'app-viewtestreport',
  imports: [CommonModule,FormsModule],
  templateUrl: './viewtestreport.component.html',
  styleUrl: './viewtestreport.component.css'
})
export class ViewtestreportComponent {
reportdata: Ireportdata[]=[];

tests: Itest[]=[];
report: any;
loading = true; // ✅ Add loading property

  constructor(
    private route: ActivatedRoute,
    private serviceserver: ServerService
  ) {}

ngOnInit() {
  const reportId = this.route.snapshot.paramMap.get('id');
  if (reportId) {
    this.serviceserver.getReportById(reportId).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
        console.log("✅ Report data:", this.report);

        // ⬇️ NEW: Fetch tests from dedicated API
        this.serviceserver.getTestsForReport(reportId).subscribe({
          next: (tests) => {
            if (tests?.length > 0) {
              const mapped = tests.map((t: any) => ({
              testName: t.testName, 
                result: t.result || '',
                notes: t.notes || '',
                unit: t.unit || '-',
                range: t.normalRange || '-',
                testAmount: t.amount || 0
              }));
              this.report.testName = JSON.stringify(mapped);
              console.log('📦 Tests loaded from /tests API:', mapped);
            } else {
              console.warn('⚠️ No tests returned from /tests API');
              this.loadUnitsAndRanges(); // fallback if no DB test data
            }
          },
          error: (err) => {
            console.error('❌ Error loading /tests data:', err);
            this.loadUnitsAndRanges(); // fallback
          }
        });
      },
      error: (err) => {
        console.error('Error fetching report:', err);
        this.loading = false;
        alert('Failed to fetch report details.');
      }
    });
  } else {
    alert('Invalid report ID!');
    this.loading = false;
  }
}

loadUnitsAndRanges() {
  const gender = this.report?.gender || 'Unknown';
  let updatedTests = [...this.parsedTests]; // Clone array

  updatedTests.forEach((test, index) => {
    this.serviceserver.getUnitsAndRange(test.testName, gender).subscribe({
      next: (data: any) => {
        console.log(`✅ Units & Range for ${test.testName}:`, data);
        updatedTests[index].unit = data.units || '-';
        updatedTests[index].range = data.normalRange || '-';
        this.report.testName = JSON.stringify(updatedTests); // Update original report
      },
      error: (err) => {
        console.warn(`⚠️ No units/range found for ${test.testName}`, err);
        updatedTests[index].unit = '-';
        updatedTests[index].range = '-';
        this.report.testName = JSON.stringify(updatedTests); // Update original report
      }
    });
  });
}

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    return formatDate(dateString, 'dd-MM-yyyy', 'en-US');
  }

  formatTime(dateTimeString: string): string {
    if (!dateTimeString) return '-';
    const time = new Date(dateTimeString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    return time;
  }

get parsedTests(): any[] {
  if (!this.report || !this.report.testName) return [];

  if (typeof this.report.testName === 'string') {
    try {
      return JSON.parse(this.report.testName);
    } catch (err) {
      console.error('❌ Failed to parse testName JSON:', err);
      return [];
    }
  }

  return Array.isArray(this.report.testName) ? this.report.testName : [];
}


  get totalAmount(): number {
  return this.parsedTests.reduce((sum, test) => sum + (test.testAmount || 0), 0);
}

  printReport() {
    window.print();
  }

downloadPDF() {
  const reportElement: any = document.querySelector('.view-report-container');

  if (!reportElement) {
    alert('Report content not found!');
    return;
  }

  html2canvas(reportElement).then((canvas) => {
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');

    const pdfWidth = 210; // A4 width
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);

    // Add watermark
    pdf.setTextColor(200);
    pdf.setFontSize(50);
    pdf.text('Micropulse Labs', pdfWidth / 2, 150, { align: 'center', angle: 45 });

    // Add signature line
    pdf.setFontSize(12);
    pdf.setTextColor(0);
    pdf.text('Authorized Signature: _______________________', 20, imgHeight + 10);

    pdf.save(`Patient_Report_${this.report?.patientId}.pdf`);
  }).catch((err) => {
    console.error('❌ PDF generation failed:', err);
    alert('Failed to generate PDF. Please try again.');
  });
}

saveResults() {
  const reportId = this.route.snapshot.paramMap.get('id');

  if (!reportId) {
    alert('Invalid report ID!');
    return;
  }

  const payload = {
    tests: this.parsedTests.map(t => ({
      testName: t.testName,
      result: t.result || '',
      notes: t.notes || ''
    }))
  };

  console.log('📦 Payload to send:', payload);

  this.serviceserver.updateTestResults(reportId, payload)
    .subscribe({
      next: (res) => {
        console.log('✅ Results updated successfully:', res);
        alert('Results saved successfully!');
      },
      error: (err) => {
        console.error('❌ Failed to save results:', err);
        alert('Failed to save results!');
      }
    });
}

}
