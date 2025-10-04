// src/app/login/patient-view-component/patient-view-component.component.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ServerService, PrescriptionSummary, LabReportSummary } from '../server.service';
import { IPatientDto } from '../i-patient-dto';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize, map } from 'rxjs/operators';

type TabId = 'personal' | 'medicines' | 'reports';

@Component({
  selector: 'app-patient-view-component',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './patient-view-component.component.html',
  styleUrls: ['./patient-view-component.component.css']
})
export class PatientViewComponentComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ServerService);

  loading = signal(true);
  error = signal<string | null>(null);

  tab = signal<TabId>('personal');

  patient = signal<IPatientDto | null>(null);
  prescriptions = signal<PrescriptionSummary[]>([]);
  reports = signal<LabReportSummary[]>([]);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id'); // route: /viewcustomer/:id
    if (!id) {
      this.error.set('Missing patientId in route.');
      this.loading.set(false);
      return;
    }
    this.fetchAll(id);
  }

  setTab(t: TabId) { this.tab.set(t); }

  /** Normalize unknown shapes (array | {rows}|{data}|null|string) to array */
  private toArray(raw: any): any[] {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.rows)) return raw.rows;
      if (Array.isArray(raw.data)) return raw.data;
      if (Array.isArray(raw.items)) return raw.items;
    }
    return [];
  }

  /** Canonical fetchAll — maps DTOs -> summaries expected by template */
  private fetchAll(patientId: string) {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      patient: this.api.getPatientById(patientId).pipe(
        catchError(() => of(null)) // treat 404 as null
      ),

      // Normalize prescriptions payload before mapping/setting
      prescriptions: this.api.getPatientPrescriptions(patientId).pipe(
        catchError(() => of([] as any)),
        map((raw: any) => {
          const list = this.toArray(raw);
          return list.map((d: any) => ({
            bill_no: d.bill_no ?? d.billNo ?? '',
            date: d.date ?? d.created_at ?? d.createdAt ?? null,
            total: Number(d.total ?? d.amount ?? 0),
            items: this.toArray(d.items).map((x: any) => ({
              name: x.name ?? x.medicine ?? x.medicine_name ?? '',
              quantity: Number(x.quantity ?? x.qty ?? 0),
              price: Number(x.price ?? x.unit_price ?? x.rate ?? 0),
            }))
          })) as PrescriptionSummary[];
        })
      ),

      // Normalize lab reports payload before mapping/setting
      reports: this.api.getPatientLabReports(patientId).pipe(
        catchError(() => of([] as any)),
        map((raw: any) => {
          const list = this.toArray(raw);
          return list.map((d: any) => ({
            id: typeof d.id === 'number' ? d.id : Number(d.id) || 0,
            report_no: d.report_no ?? d.reportNo ?? null,
            created_at: d.created_at ?? d.createdAt ?? d.reported_at ?? d.reportedAt ?? null,
            status: d.status ?? 'pending',
            amount: d.amount != null ? Number(d.amount) : null,
            due: d.due != null ? Number(d.due) : null,
            // optional extras
            lab_no: d.lab_no ?? d.labNo ?? null,
            test_name: d.test_name ?? d.testName ?? ''
          })) as LabReportSummary[];
        })
      )
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ patient, prescriptions, reports }) => {
          this.patient.set(patient);
          this.prescriptions.set(prescriptions ?? []);
          this.reports.set(reports ?? []);
        },
        error: (err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          this.error.set(msg || 'Failed to load patient data.');
        }
      });
  }

  back() { this.router.navigate(['/newcustomer']); }

  edit() {
    const p = this.patient();
    if (!p) return;
    this.router.navigate(['/editcustomer', p.patientId]);
  }

  fmt(d?: string | null) {
    if (!d) return '—';
    const t = Date.parse(d);
    return Number.isNaN(t) ? d : new Date(t).toLocaleString();
  }

  money(n?: number | null) {
    if (n == null) return '—';
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
  }
}
