import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ServerService } from '../server.service';
import { IPatientDto } from '../i-patient-dto';

@Component({
  selector: 'app-patient-edit.component',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './patient-edit.component.component.html',
  styleUrls: ['./patient-edit.component.component.css']
})
export class PatientEditComponentComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ServerService);

  loading = signal<boolean>(true);
  saving  = signal<boolean>(false);
  patient = signal<IPatientDto | null>(null);
  error   = signal<string | null>(null);

  form = this.fb.group({
    patientId:     this.fb.control<string>({ value: '', disabled: true } as any),
    patientName:   this.fb.control<string>('', { validators: [Validators.required, Validators.minLength(2)] }),
    gender:        this.fb.control<string>(''),
    age:           this.fb.control<number | null>(null),
    contactNumber: this.fb.control<string>(''),
    email:         this.fb.control<string>('', { validators: [Validators.email] }),
    address:       this.fb.control<string>(''),
    dob:           this.fb.control<string>(''),
    allergies:     this.fb.control<string>(''),
    last_visit:    this.fb.control<string>(''),
  });

  ngOnInit(): void {
    // route is: editcustomer/:id  → read 'id'
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('Missing patientId in route.');
      this.loading.set(false);
      return;
    }
    this.fetchPatient(id);
  }

  private fetchPatient(patientId: string) {
    this.loading.set(true);
    this.api.getPatientById(patientId).subscribe({
      next: (p) => {
        this.patient.set(p);
        this.form.patchValue({
          patientId:       p.patientId,
          patientName:     p.patientName ?? '',
          gender:          p.gender ?? '',
          age:             p.age ?? null,
          contactNumber:   p.contactNumber ?? '',
          email:           p.email ?? '',
          address:         p.address ?? '',
          dob:             p.dob ?? '',
          allergies:       p.allergies ?? '',
          last_visit:      p.last_visit ?? '',
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        this.error.set(msg || 'Failed to load patient.');
        this.loading.set(false);
      }
    });
  }

  back() {
    this.router.navigate(['/newcustomer']); // or '/patients' if that's your list route
  }

  save() {
    if (this.form.invalid || !this.patient()) return;
    this.saving.set(true);

    const raw = this.form.getRawValue() as {
      patientName: string; gender: string; age: number | null;
      contactNumber: string; email: string; address: string; dob: string;
      allergies: string; last_visit: string;
    };

    const payload: Partial<IPatientDto> = {
      patientId: this.patient()!.patientId,
      patientName: raw.patientName,
      gender: raw.gender || null,
      age: raw.age == null ? null : Number(raw.age),
      contactNumber: raw.contactNumber || null,
      email: raw.email || null,
      address: raw.address || null,
      dob: raw.dob || null,
      allergies: raw.allergies || null,
      last_visit: raw.last_visit || null,
    };

    // ✅ use the correct service method name and keep patientId as string
    this.api.updatecustomer(this.patient()!.patientId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        alert('Patient updated successfully.');
        this.back();
      },
      error: (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        this.saving.set(false);
        alert('Update failed: ' + msg);
      }
    });
  }
}
