import { Component, computed, signal, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ServerService, MedicineDto, SupplierDto } from '../server.service';

type SectionId = 'inventory';
type UnitOption = { value: string; label: string };

@Component({
  selector: 'app-addmedicine',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './addmedicine.component.html',
  styleUrls: ['./addmedicine.component.css'],
})
export class AddmedicineComponent implements OnInit {
  constructor(
    private api: ServerService,
    @Inject(PLATFORM_ID) platformId: Object
  ) { this.isBrowser = isPlatformBrowser(platformId); }

  /* -------------------- UI / State -------------------- */
  isBrowser = false;
  currentSection = signal<SectionId>('inventory');

  medicines = signal<MedicineDto[]>([]);
  medicineSearch = signal('');
  suppliers = signal<SupplierDto[]>([]);
  supplierMode: 'existing' | 'new' = 'existing';
  trackSup = (_: number, s: SupplierDto) => s.id;

  addMedicineOpen = signal(false);
  addMedBusy = signal(false);

  // Category → Unit options
  categoryIsOther = false;

  // Default: tablet flow
  unitOptions: UnitOption[] = [];
  unit: string = 'tablet';

  // Quantity preview models
  qtyModel: number | null = null;
  tabsPerStripModel: number | null = null;
  stripsPerBoxModel: number | null = null;

  // GST preview helpers
  gstPreview = signal<number | null>(null);
  calcSplitGSTPreview(total: number | null, _which: 'sgst'|'cgst') {
    if (total == null || isNaN(total)) return '';
    return (total / 2).toFixed(2);
  }

  /* -------------------- Category → Units map -------------------- */
  private readonly CATEGORY_UNIT_MAP: Record<string, UnitOption[]> = {
    Tablet:  [{ value: 'tablet', label: 'tablets' }, { value: 'strip', label: 'strips' }, { value: 'box', label: 'boxes' }],
    Capsule: [{ value: 'tablet', label: 'capsules' }, { value: 'strip', label: 'strips' }, { value: 'box', label: 'boxes' }],
    Syrup:   [{ value: 'ml',     label: 'ml' }, { value: 'bottle', label: 'bottles' }],
    Injection: [{ value: 'vial', label: 'vials' }, { value: 'ampoule', label: 'ampoules' }, { value: 'ml', label: 'ml' }],
    Ointment: [{ value: 'tube', label: 'tubes' }, { value: 'g', label: 'grams' }],
    Drops:    [{ value: 'ml', label: 'ml' }, { value: 'bottle', label: 'bottles' }, { value: 'drop', label: 'drops' }],
    Inhaler:  [{ value: 'inhaler', label: 'inhalers' }, { value: 'puff', label: 'puffs' }],
    Powder:   [{ value: 'sachet', label: 'sachets' }, { value: 'g', label: 'grams' }],
    Other:    [{ value: 'unit', label: 'units' }],
    '':       [{ value: 'unit', label: 'units' }],
  };

  /* -------------------- Lifecycle -------------------- */
  ngOnInit() {
    // initialize default unit choices
    this.applyCategoryUnits('Tablet');

    if (!this.isBrowser) return;
    this.loadMedicines();
    this.loadSuppliers();
  }

  /* -------------------- Data loads -------------------- */
  loadMedicines(q = '') {
    this.api.getMedicines(q).subscribe({
      next: rows => this.medicines.set(rows ?? []),
      error: err => this.notify('Failed to load medicines: ' + (err?.message || err))
    });
  }

  loadSuppliers() {
   this.api.getSuppliers().subscribe({
  next: (rows: SupplierDto[]) => this.suppliers.set(rows ?? []),
  error: (err: any) => this.notify('Failed to load suppliers: ' + (err?.message || err)),
});
  }

  filteredMedicines = computed(() => {
    const term = this.medicineSearch().toLowerCase().trim();
    const list = this.medicines();
    if (!term) return list;
    return list.filter(m =>
      ((m.name ?? '') + ' ' + (m.batch ?? '') + ' ' + (m.barcode ?? ''))
        .toLowerCase()
        .includes(term)
    );
  });

  /* -------------------- Helpers -------------------- */
  private notify(msg: string) {
    if (this.isBrowser && typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(msg);
    } else {
      console.error('[AddmedicineComponent]', msg);
    }
  }

  private applyCategoryUnits(category: string) {
    const opts = this.CATEGORY_UNIT_MAP[category] ?? this.CATEGORY_UNIT_MAP['Other'];
    this.unitOptions = opts;
    this.unit = opts[0]?.value ?? 'unit';
  }

  onCategoryChange(ev: Event) {
    const val = (ev.target as HTMLSelectElement).value;
    this.categoryIsOther = val === 'Other';
    this.applyCategoryUnits(val);

    // Reset pack-size helpers when leaving tablet context
    if (!this.isTabletPackContext) {
      this.tabsPerStripModel = null;
      this.stripsPerBoxModel = null;
    }
  }

  onUnitChange(ev: Event) {
    this.unit = (ev.target as HTMLSelectElement).value;
  }

  get isTabletPackContext(): boolean {
    return ['tablet', 'strip', 'box'].includes(this.unit);
  }

  unitLabel(): string {
    return this.unitOptions.find(o => o.value === this.unit)?.label ?? 'units';
  }

  unitPreviewLabel(): string {
    // What the preview number represents
    return this.isTabletPackContext ? 'tablets' : this.unitLabel();
  }

  stockPreview(q?: number, tps?: number, spb?: number): number {
    const qty = q || 0, tabletsPerStrip = tps || 0, stripsPerBox = spb || 0;

    // Tablet/Capsule context converts to tablets
    if (this.unit === 'tablet') return qty;
    if (this.unit === 'strip')  return qty * tabletsPerStrip;
    if (this.unit === 'box')    return qty * tabletsPerStrip * stripsPerBox;

    // Everything else = store/display as the chosen unit
    return qty;
  }

  /* -------------------- Modal controls -------------------- */
  openAddMedicineModal() { this.addMedicineOpen.set(true); }
  closeAddMedicineModal() { if (!this.addMedBusy()) this.addMedicineOpen.set(false); }

  /* -------------------- Submit -------------------- */
  addMedicineFromForm(ev: Event) {
    ev.preventDefault();
    if (this.addMedBusy()) return;
    this.addMedBusy.set(true);

    const form = ev.target as HTMLFormElement;
    const fd = new FormData(form);

    const name   = (fd.get('medicineName') as string || '').trim();
    const batch  = (fd.get('batchNumber') as string || '').trim();
    const expiry = (fd.get('expiryDate') as string || '').trim();
// After reading barcode/generic etc.
const location = (fd.get('location') as string || '').trim() || null;

    // Pricing
    const purchase_price = +(fd.get('purchasePrice') as string || '0');
    const sale_price     = +(fd.get('salePrice') as string || '0');
    const mrp            = +(fd.get('mrp') as string || '0');

    // GST
    const gstPercentStr = (fd.get('gstPercent') as string || '').trim();
    const gst_percent   = gstPercentStr ? +gstPercentStr : null;
    const sgst_percent  = gst_percent != null ? +(gst_percent / 2).toFixed(2) : null;
    const cgst_percent  = gst_percent != null ? +(gst_percent / 2).toFixed(2) : null;

    // Other
    const generic  = (fd.get('genericName') as string || '').trim() || null;
    const barcode  = (fd.get('barcode') as string || '').trim() || null;

    // Category (with "Other" custom)
    const categoryRaw   = ((fd.get('category') as string) || '').trim();
    const categoryOther = ((fd.get('categoryOther') as string) || '').trim();
    const category = (categoryRaw === 'Other' ? (categoryOther || '') : categoryRaw) || null;

    if (categoryRaw === 'Other' && !categoryOther) {
      this.notify('Please enter a custom category.');
      this.addMedBusy.set(false);
      return;
    }

    // Supplier
    const supplierMode   = (fd.get('supplierMode') as string) || 'existing';
    const supplierIdStr  = (fd.get('supplierId') as string || '').trim();
    const supplier_id_existing = supplierIdStr ? +supplierIdStr : null;

    const newSupplierName    = (fd.get('newSupplierName') as string || '').trim();
    const newSupplierMobile  = (fd.get('newSupplierMobile') as string || '').trim();
    const newSupplierGst     = (fd.get('newSupplierGst') as string || '').trim();
    const newSupplierAddress = (fd.get('newSupplierAddress') as string || '').trim();

    // Quantity + unit
    const qty          = +(fd.get('quantity') as string || '0');
    const qtyUnit      = (fd.get('quantityUnit') as string || 'unit');
    const tabsPerStrip = +(fd.get('tabsPerStrip') as string || '0');
    const stripsPerBox = +(fd.get('stripsPerBox') as string || '0');

    // Validate pack sizes only in tablet context
    if (['strip','box'].includes(qtyUnit)) {
      if (!tabsPerStrip) { this.notify('Enter Tablets per Strip.'); this.addMedBusy.set(false); return; }
      if (qtyUnit === 'box' && !stripsPerBox) { this.notify('Enter Strips per Box.'); this.addMedBusy.set(false); return; }
    }

    // Normalize stock:
    // - tablets/strips/boxes → tablets
    // - everything else → as typed quantity (ml, bottles, etc.)
    let stockForStorage = qty;
    if (qtyUnit === 'strip') stockForStorage = qty * tabsPerStrip;
    else if (qtyUnit === 'box') stockForStorage = qty * tabsPerStrip * stripsPerBox;

    if (!name || !batch || !expiry) { this.notify('Medicine Name, Batch and Expiry are required.'); this.addMedBusy.set(false); return; }
    if (!purchase_price || !sale_price) { this.notify('Purchase Price and Sale Price are required.'); this.addMedBusy.set(false); return; }

    const submitMedicine = (supplier_id: number | null) => {
      this.api.addMedicine({
        name, batch, expiry,
        stock: stockForStorage,
        price: sale_price,
        mrp: mrp || sale_price,
        purchase_price,
        sale_price,
        sgst_percent: sgst_percent ?? undefined,
        cgst_percent: cgst_percent ?? undefined,
        barcode,
        generic_name: generic,
        supplier_id: supplier_id ?? null,
        category,
         location
      }).subscribe({
        next: () => {
          this.notify('Medicine added.');
          form.reset();
          this.closeAddMedicineModal();
          this.loadMedicines();
        },
        error: err => this.notify('Failed to add medicine: ' + (err?.message || err)),
        complete: () => this.addMedBusy.set(false)
      });
    };

    if (supplierMode === 'new') {
      if (!newSupplierName) { this.notify('Company Name is required for new supplier.'); this.addMedBusy.set(false); return; }
      this.api.addSupplier({
        name: newSupplierName,
        contact: newSupplierMobile || null,
        gst: newSupplierGst || null,
        address: newSupplierAddress || null
      }).subscribe({
        next: res => submitMedicine(res?.id ?? null),
        error: err => { this.notify('Failed to add supplier: ' + (err?.message || err)); this.addMedBusy.set(false); }
      });
    } else {
      submitMedicine(supplier_id_existing);
    }
  }

  /* -------------------- Badge helpers (unchanged) -------------------- */
  private daysToExpiry(iso?: string | null) {
    if (!iso) return 9999;
    const d = new Date(iso); if (isNaN(+d)) return 9999;
    const today = new Date();
    return Math.ceil((+d - +today) / (1000 * 60 * 60 * 24));
  }
  statusBadge(m: MedicineDto): 'low' | 'near' | 'good' {
    if ((m.stock ?? 0) <= 10) return 'low';
    if (this.daysToExpiry(m.expiry) <= 30) return 'near';
    return 'good';
  }
  statusText(s: 'low'|'near'|'good') { return s === 'low' ? 'Low Stock' : s === 'near' ? 'Near Expiry' : 'Good'; }
  statusClass(s: 'low'|'near'|'good') {
    return s === 'low' ? 'badge-low' : s === 'near' ? 'badge-near' : 'badge-good';
  }
  trackMed = (_: number, m: MedicineDto) => m.id;

  onSupplierModeChange(v: 'existing' | 'new') { this.supplierMode = v; }
  scanBarcode() {
    if (!this.isBrowser) return;
    const code = prompt('Scan/Enter barcode:');
    if (code) this.medicineSearch.set(code.trim());
  }
  deleteMedicine(id: number) {
    if (!confirm('Delete this medicine?')) return;
    this.api.deleteMedicine(id).subscribe({
      next: () => this.loadMedicines(),
      error: err => this.notify('Failed to delete medicine: ' + (err?.message || err))
    });
  }


  // After reading barcode/generic etc.

}
