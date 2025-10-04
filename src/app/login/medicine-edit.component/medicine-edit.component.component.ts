import { Component, EventEmitter, Input, Output, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ServerService, MedicineDto, SupplierDto } from '../server.service';

type EditForm = FormGroup<{
  name: FormControl<string>;
  generic_name: FormControl<string | null>;
  composition: FormControl<string | null>;
  compound: FormControl<string | null>;
  barcode: FormControl<string | null>;
  batch: FormControl<string | null>;
  category: FormControl<string | null>;
  supplier_id: FormControl<number | null>;

  stock: FormControl<number | null>;
  expiry: FormControl<string | null>;       // yyyy-MM-ddTHH:mm
  mrp: FormControl<number | null>;
  price: FormControl<number | null>;

  purchase_price: FormControl<number | null>;
  sale_price: FormControl<number | null>;
  sgst_percent: FormControl<number | null>;
  cgst_percent: FormControl<number | null>;

  location: FormControl<string | null>;
  notes: FormControl<string | null>;
}>;

@Component({
  selector: 'app-medicine-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './medicine-edit.component.component.html',
  styleUrls: ['./medicine-edit.component.component.css']
})
export class MedicineEditComponentComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<MedicineDto>();

  loading = false;
  saving = false;

  suppliers: SupplierDto[] = [];
  categories = ['Tablet','Capsule','Syrup','Injection','Ointment','Drops','Inhaler','Powder','Other'];

  private _medicine: MedicineDto | null = null;
  @Input() set medicine(m: MedicineDto | null) {
    this._medicine = m;
    if (m) this.patchForm(m);
  }
  get medicine(): MedicineDto | null { return this._medicine; }

  form: EditForm;

  constructor(
    private fb: FormBuilder,
    private api: ServerService,
    private route: ActivatedRoute,
    private router: Router,
  ) {
    this.form = this.fb.nonNullable.group({
      name: this.fb.nonNullable.control('', { validators: [Validators.required, Validators.minLength(2)] }),
      generic_name: this.fb.control<string | null>(null),
      composition: this.fb.control<string | null>(null),
      compound: this.fb.control<string | null>(null),
      barcode: this.fb.control<string | null>(null),
      batch: this.fb.control<string | null>(null),
      category: this.fb.control<string | null>(null),
      supplier_id: this.fb.control<number | null>(null),

      stock: this.fb.control<number | null>(null, { validators: [Validators.required, Validators.min(0)] }),
      expiry: this.fb.control<string | null>(null),
      mrp: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      price: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),

      purchase_price: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      sale_price: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      sgst_percent: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      cgst_percent: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),

      location: this.fb.control<string | null>(null),
      notes: this.fb.control<string | null>(null),
    });
  }

  ngOnInit() {
    // Load suppliers for select
    this.api.getSuppliers().subscribe({
      next: rows => this.suppliers = rows ?? [],
      error: () => console.warn('Failed to load suppliers')
    });

    // Routed usage fallback: /pharmacy/medicines/:id/edit
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!this.medicine && idParam) {
      const id = Number(idParam);
      if (Number.isFinite(id)) this.loadById(id);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); this.cancel(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      this.save();
    }
  }

  private notify(msg: string) {
    if (typeof window !== 'undefined') window.alert(msg);
    else console.error('[SSR notify]', msg);
  }

  private loadById(id: number) {
    this.loading = true;
    this.api.getMedicineById(id).subscribe({
      next: (m) => { this._medicine = m; this.patchForm(m); },
      error: () => { this.notify('Failed to load medicine'); this.safeCloseOrBack(); },
      complete: () => { this.loading = false; }
    });
  }

  private patchForm(m: MedicineDto) {
    this.form.reset({
      name: m.name ?? '',
      generic_name: (m as any).generic_name ?? null,
      composition: (m as any).composition ?? null,
      compound: (m as any).compound ?? null,
      barcode: m.barcode ?? null,
      batch: m.batch ?? null,
      category: (m as any).category ?? null,
      supplier_id: (m as any).supplier_id ?? null,

      stock: Number(m.stock ?? 0),
      expiry: this.toInputDateTime(m.expiry),
      mrp: m.mrp != null ? Number(m.mrp) : null,
      price: m.price != null ? Number(m.price) : null,

      purchase_price: (m as any).purchase_price != null ? Number((m as any).purchase_price) : null,
      sale_price: (m as any).sale_price != null ? Number((m as any).sale_price) : null,
      sgst_percent: (m as any).sgst_percent != null ? Number((m as any).sgst_percent) : null,
      cgst_percent: (m as any).cgst_percent != null ? Number((m as any).cgst_percent) : null,

      location: (m as any).location ?? null,
      notes: (m as any).notes ?? null,
    });
    this.form.markAsPristine();
  }

  cancel() { this.safeCloseOrBack(); }
  private safeCloseOrBack() {
    if (this.close.observed) this.close.emit();
    else this.router.navigate(['/pharmacy']);
  }

  // Dates
  private toIsoForApi(val: string | null): string | undefined {
    if (!val) return undefined;
    const isLocal = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val);
    if (isLocal) return val + ':00';
    const dmy = /^(\d{2})-(\d{2})-(\d{4}) ?(\d{2}):(\d{2})$/;
    const m = val.match(dmy);
    if (m) {
      const [, dd, mm, yyyy, HH, MM] = m;
      return `${yyyy}-${mm}-${dd}T${HH}:${MM}:00`;
    }
    return val;
  }
  private toInputDateTime(iso?: string | null) {
    if (!iso) return null;
    const d = new Date(iso); if (isNaN(+d)) return null;
    const pad = (n: number) => String(n).padStart(2,'0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private buildPayload(): Partial<MedicineDto> {
    const v = this.form.getRawValue();
    return {
      name: (v.name || '').trim(),
      generic_name: v.generic_name ?? undefined,
      composition: v.composition ?? undefined,
      compound: v.compound ?? undefined,
      barcode: v.barcode ?? undefined,
      batch: v.batch ?? undefined,
      category: v.category ?? undefined,
      supplier_id: v.supplier_id != null ? Number(v.supplier_id) : undefined,

      stock: v.stock != null ? Number(v.stock) : undefined,
      expiry: this.toIsoForApi(v.expiry),
      mrp: v.mrp != null ? Number(v.mrp) : undefined,
      price: v.price != null ? Number(v.price) : undefined,

      purchase_price: v.purchase_price != null ? Number(v.purchase_price) : undefined,
      sale_price: v.sale_price != null ? Number(v.sale_price) : undefined,
      sgst_percent: v.sgst_percent != null ? Number(v.sgst_percent) : undefined,
      cgst_percent: v.cgst_percent != null ? Number(v.cgst_percent) : undefined,

      location: v.location ?? undefined,
      notes: v.notes ?? undefined,
    } as Partial<MedicineDto>;
  }

  save() {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }

  const payload = this.buildPayload();
  const id = this.medicine?.id ?? Number(this.route.snapshot.paramMap.get('id'));
  if (!Number.isFinite(id)) { this.notify('Invalid medicine id'); return; }

  this.saving = true;
  this.api.updateMedicine(id as number, payload).subscribe({
    next: (updated: MedicineDto) => {
      this.saving = false;

      // Let parent refresh if it wants
      this.updated.emit(updated);

      // ✅ Always close the sheet after a successful save
      this.safeCloseOrBack();
    },
    error: (err: unknown) => {
      this.saving = false;
      this.notify('Failed to update medicine. Please try again.');
      console.error('UPDATE /medicines error', err);
    }
  });
}

}
