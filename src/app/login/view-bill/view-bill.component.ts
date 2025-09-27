import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ServerService } from '../server.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-view-bill',
    standalone: true, 
  imports: [CommonModule,FormsModule,RouterModule],
  templateUrl: './view-bill.component.html',
  styleUrl: './view-bill.component.css'
})
export class ViewBillComponent {
 report: any;

  constructor(
    private route: ActivatedRoute,
    private serverService: ServerService
  ) {}

  ngOnInit() {
    const patientId = this.route.snapshot.paramMap.get('patientId');
    if (patientId) {
      this.serverService.getReportByPatientId(patientId).subscribe(
  (res: any) => {
    console.log("🟢 Raw response from API:", res);
    if (Array.isArray(res) && res.length > 0) {
      res.sort((a: any, b: any) => {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
      this.report = res[0];
    } else {
      this.report = res;
    }

    console.log("🟢 Final this.report:", this.report);
    console.log("🟢 this.report.tests:", this.report.tests);
  },
  (err) => {
    console.error('❌ Failed to fetch bill:', err);
  }
);
    }
  }

  
  printBill() {
    window.print();
  }

}
