// src/app/login/pharmacycomponent/pharmacycomponent.component.ts
import { Component, OnInit, computed, effect, signal, ElementRef, ViewChild, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormControl, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import {ServerService,MedicineDto,PatientDto,SupplierDto,PurchaseOrderDto,ActivityItem,ActivityType} from '../server.service';
import { RouterModule, Router } from '@angular/router';   // ✅ Router from @angular/router

type SectionId =
  | 'dashboard'
  | 'inventory'
  | 'prescriptions'
  | 'patients'
  | 'billing'
  | 'suppliers'
  | 'reports'
  | 'compliance';

interface BillItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

@Component({
  selector: 'app-pharmacycomponent',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, RouterModule],
  templateUrl: './pharmacycomponent.component.html',
  styleUrls: ['./pharmacycomponent.component.css'],
})
export class PharmacycomponentComponent implements OnInit {
showCompound = signal(true); // set false to hide everywhere

    goToSales() { this.router.navigate(['/sales']); }

  public isBrowser = false;

  // ----- UI State -----
  sidebarOpen = signal(false);
  currentSection = signal<SectionId>('dashboard');

  // Modals
  addMedicineOpen = signal(false);
  addPatientOpen = signal(false);

  // Edit modal state
  editOpen = signal(false);
  editingId = signal<number | null>(null);

  // current selected medicine (used by template binding)
  selectedMedicine = signal<MedicineDto | null>(null);

  // ===== Edit form =====
  editForm!: FormGroup<{
    name: FormControl<string>;
    barcode: FormControl<string | null>;
    batch: FormControl<string | null>;
    stock: FormControl<number | null>;
    expiry: FormControl<string | null>;
    mrp: FormControl<number | null>;
    price: FormControl<number | null>;
    location: FormControl<string | null>;
    notes: FormControl<string | null>;
  }>;

  // Header info
  branchName = 'Main Branch';
  userDisplay = 'Dr. Pharmacist';

  // Dashboard stats
  dashboardTodaySales = signal(0);
  dashboardMonthSales = signal(0);

  // Alerts
  urgentExpiringCount = signal(0);
  urgentLowStockCount = signal(0);

  // ----- Data Stores -----
  medicines = signal<MedicineDto[]>([]);
  patients  = signal<PatientDto[]>([]);
  suppliers = signal<SupplierDto[]>([]);
  purchaseOrders = signal<PurchaseOrderDto[]>([]);

  // ----- Filters / Inputs -----
  medicineSearch = signal('');
  patientSearchInput = signal('');
  medicineSearchBilling = signal('');

  // Billing form fields
  customerName = signal('');
  customerPhone = signal('');
  paymentMode = signal<'cash' | 'upi' | 'card' | 'insurance'>('cash');
  discountPercent = signal<number>(0);

  // Billing state
  billItems = signal<BillItem[]>([]);
  billCounter = signal(1001);

  // Print cache values (for invoice preview)
  printTotals = { subtotal: '₹0.00', discount: '₹0.00', gst: '₹0.00', total: '₹0.00' };

  // ----- Computed lists -----
  filteredMedicines = computed(() => {
    const term = this.medicineSearch().toLowerCase().trim();
    if (!term) return this.medicines();
    return this.medicines().filter(r =>
      (r.name + ' ' + r.batch + ' ' + (r.barcode ?? '')).toLowerCase().includes(term)
    );
  });

  filteredPatients = computed(() => {
    const term = this.patientSearchInput().toLowerCase().trim();
    if (!term) return this.patients();
    return this.patients().filter(p =>
      (p.patientId + ' ' + p.patientName + ' ' + (p.contactNumber ?? '')).toLowerCase().includes(term)
    );
  });

  // Bill totals
  billSubtotal       = computed(() => this.billItems().reduce((s, i) => s + i.price * i.quantity, 0));
  billDiscountAmt    = computed(() => this.billSubtotal() * ((this.discountPercent() || 0) / 100));
  billAfterDiscount  = computed(() => this.billSubtotal() - this.billDiscountAmt());
  billGstAmt         = computed(() => this.billAfterDiscount() * 0.12);
  billTotal          = computed(() => this.billAfterDiscount() + this.billGstAmt());

  // ===== Recent Activity state =====
  recentActivity = signal<ActivityItem[]>([]);

  constructor(
    private api: ServerService,
    private fb: FormBuilder,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    this.editForm = this.fb.nonNullable.group({
      name: this.fb.nonNullable.control('', { validators: [Validators.required, Validators.minLength(2)] }),
      barcode: this.fb.control<string | null>(null),
      batch: this.fb.control<string | null>(null),
      stock: this.fb.control<number | null>(null, { validators: [Validators.required, Validators.min(0)] }),
      expiry: this.fb.control<string | null>(null),
      mrp: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      price: this.fb.control<number | null>(null, { validators: [Validators.min(0)] }),
      location: this.fb.control<string | null>(null),
      notes: this.fb.control<string | null>(null),
    });

// Guarantees at least one "Low stock alert" once medicines are loaded
effect(() => {
  const meds = this.medicines();
  const acts = this.recentActivity();

  // need inventory first
  if (!meds.length) return;

  // already have a low-stock alert? nothing to do
  if (acts.some(a => a.type === 'low_stock')) return;

  // pick the lowest-stock item (<= 10 by default)
  const LOW_STOCK_THRESHOLD = 10;
  const low = meds
    .filter(m => (m.stock ?? 0) <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))[0];

  if (!low) return;

  const item = {
    type: 'low_stock' as const,
    title: `Low stock alert - ${low.name}`,
    at: new Date().toISOString(),
  };

  const list = [item, ...acts].slice(0, 10);
  this.recentActivity.set(list);
  // persist so it survives refresh
  try { if (this.isBrowser) localStorage.setItem('pcp_recent_activity', JSON.stringify(list)); } catch {}
});

  }

  // ===== Lifecycle =====
  ngOnInit() {
    this.seedActivityFromCache();   // prefill widget from cache
    this.reloadAll();
    if (this.isBrowser) window.addEventListener('keydown', this.onEscClose);
  }
  ngOnDestroy() { if (this.isBrowser) window.removeEventListener('keydown', this.onEscClose); }
  private onEscClose = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.editOpen()) this.closeEdit(); };

  // ===== Recent Activity: API + fallback + cache =====
  private ACTIVITY_CACHE_KEY = 'pcp_recent_activity';

  private saveActivityToCache(list: ActivityItem[]) {
    if (!this.isBrowser) return;
    try { localStorage.setItem(this.ACTIVITY_CACHE_KEY, JSON.stringify(list)); } catch {}
  }
  private loadActivityFromCache(): ActivityItem[] {
    if (!this.isBrowser) return [];
    try { return JSON.parse(localStorage.getItem(this.ACTIVITY_CACHE_KEY) || '[]') as ActivityItem[]; }
    catch { return []; }
  }
  private seedActivityFromCache() {
    const cached = this.loadActivityFromCache();
    if (cached.length) this.recentActivity.set(cached);
  }

  /** ✅ The missing method — add one activity, cache, clamp to 10 */
  private pushActivity(a: ActivityItem) {
    const list = [a, ...this.recentActivity()].slice(0, 10);
    this.recentActivity.set(list);
    this.saveActivityToCache(list);
  }

  /** Add a sale + a patient item if missing */
  private ensureActivityCompleteness(rows: ActivityItem[], limit = 10): ActivityItem[] {
    const list = [...rows];
    const nowIso = new Date().toISOString();

    if (!list.some(r => r.type === 'patient')) {
      const latest = [...this.patients()]
        .sort((a, b) => (b.last_visit ?? '').localeCompare(a.last_visit ?? ''))[0];
      if (latest) {
        list.unshift({
          type: 'patient',
          title: latest.patientName ? `New patient registered - ${latest.patientName}` : 'New patient registered',
          at: latest.last_visit ?? nowIso
        });
      }
    }

    if (!list.some(r => r.type === 'sale')) {
      const cachedSale = this.loadActivityFromCache().find(a => a.type === 'sale');
      if (cachedSale) list.unshift(cachedSale);
      else if (this.dashboardTodaySales() > 0) {
        list.unshift({
          type: 'sale',
          title: `Sale completed - ₹${this.dashboardTodaySales().toLocaleString('en-IN')}`,
          at: nowIso
        });
      }
    }

    return list.sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, limit);
  }

  loadRecentActivity() {
    this.api.getRecentActivity(10).subscribe({
      next: (rows) => {
        const finalList = this.ensureActivityCompleteness(Array.isArray(rows) ? rows : [], 10);
        this.recentActivity.set(finalList);
        this.saveActivityToCache(finalList);
      },
      error: () => {
        const local = this.ensureActivityCompleteness([], 10);
        this.recentActivity.set(local);
        this.saveActivityToCache(local);
      },
    });
  }

  // tiny "time ago"
timeAgo(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(+d)) return 'just now';
  const s = Math.floor((Date.now() - +d) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h} hour${h>1?'s':''} ago`;
  const days = Math.floor(h / 24); return `${days} day${days>1?'s':''} ago`;
}


  iconClass(t: ActivityType) {
    return t === 'sale'      ? 'fas fa-shopping-cart text-green-500'
         : t === 'low_stock' ? 'fas fa-exclamation-triangle text-orange-500'
                             : 'fas fa-user text-blue-500';
  }
trackByIdx = (i: number) => i;

  // ===== LOADERS =====
  reloadAll() {
    this.loadMedicines();
    this.loadPatients();
    this.loadSuppliers();
    this.loadPOs();
    this.loadDashboard();
    this.loadRecentActivity();
  }

  loadMedicines(q = '') {
    this.api.getMedicines(q).subscribe({
      next: rows => {
        const normalized = rows.map(r => ({
          ...r,
          mrp: +(<any>r).mrp,
          price: +(<any>r).price,
          stock: +(<any>r).stock
        }));
        this.medicines.set(normalized);
        const low  = normalized.filter(m => m.stock <= 10).length;
        const near = normalized.filter(m => this.daysToExpiry(m.expiry) <= 30).length;
        this.urgentLowStockCount.set(low);
        this.urgentExpiringCount.set(near);

        if (this.recentActivity().length) {
          const enriched = this.ensureActivityCompleteness(this.recentActivity());
          this.recentActivity.set(enriched);
          this.saveActivityToCache(enriched);
        }
      },
      error: err => alert('Failed to load medicines: ' + err.message),
    });
  }

  loadPatients(q = '') {
    this.api.getPatients(q).subscribe({
      next: rows => {
        this.patients.set(rows);
        if (this.recentActivity().length) {
          const enriched = this.ensureActivityCompleteness(this.recentActivity());
          this.recentActivity.set(enriched);
          this.saveActivityToCache(enriched);
        }
      },
      error: err => alert('Failed to load patients: ' + err.message),
    });
  }

  loadSuppliers() {
    this.api.getSuppliers().subscribe({
      next: rows => this.suppliers.set(rows),
      error: err => alert('Failed to load suppliers: ' + err.message),
    });
  }

  loadPOs() {
    this.api.getPurchaseOrders().subscribe({
      next: rows => this.purchaseOrders.set(rows),
      error: err => alert('Failed to load purchase orders: ' + err.message),
    });
  }

  loadDashboard() {
    this.api.getSalesSummary().subscribe({
      next: s => {
        this.dashboardTodaySales.set(s.today);
        this.dashboardMonthSales.set(s.month);
        if (this.recentActivity().length) {
          const enriched = this.ensureActivityCompleteness(this.recentActivity());
          this.recentActivity.set(enriched);
          this.saveActivityToCache(enriched);
        }
      },
      error: () => {/* ignore */},
    });
  }

  // ===== Nav =====
  toggleSidebar() { this.sidebarOpen.update(v => !v); }
  showSection(id: SectionId) { this.currentSection.set(id); if (this.isMobile()) this.sidebarOpen.set(false); }
  isActive(id: SectionId) { return this.currentSection() === id; }
  private isMobile() { return this.isBrowser ? window.innerWidth < 1024 : false; }

  // ===== Helpers =====
  daysToExpiry(expiry: string): number {
    if (!expiry) return 9999;
    const expiryDate = new Date(expiry);
    const today = new Date();
    return Math.ceil((+expiryDate - +today) / (1000 * 60 * 60 * 24));
  }
  statusBadge(m: MedicineDto): 'low' | 'near' | 'good' {
    if ((m.stock ?? 0) <= 10) return 'low';
    if (this.daysToExpiry(m.expiry) <= 30) return 'near';
    return 'good';
  }
  statusText(s: 'low'|'near'|'good') { return s === 'low' ? 'Low Stock' : s === 'near' ? 'Near Expiry' : 'Good'; }
  statusClass(s: 'low'|'near'|'good') {
    return s === 'low' ? 'bg-red-100 text-red-800'
         : s === 'near' ? 'bg-orange-100 text-orange-800'
                        : 'bg-green-100 text-green-800';
  }

  // ===== Inventory (API-bound) =====
  openAddMedicineModal() { this.addMedicineOpen.set(true); }
  closeAddMedicineModal() { this.addMedicineOpen.set(false); }

  addMedicine(form: HTMLFormElement) {
    const fd = new FormData(form);
    const name      = (fd.get('medicineName') as string)?.trim();
    const batch     = (fd.get('batchNumber') as string)?.trim();
    const expiry    = (fd.get('expiryDate') as string)?.trim();
    const stock     = +(fd.get('quantity') as string || '0');
    const price     = +(fd.get('unitPrice') as string || '0');
    const mrp       = +(fd.get('mrp') as string || '0');
    const barcode   = (fd.get('barcode') as string || '').trim();
    const genericNm = (fd.get('genericName') as string || '').trim();

    if (!name || !batch || !expiry) { alert('Name, Batch and Expiry are required'); this.addMedBusy.set(false); return; }

    const sup = this.suppliers().find(s => s.name === (fd.get('supplier') as string)?.trim());

    this.api.addMedicine({
      name,
      generic_name: genericNm || null,
      batch,
      barcode: barcode || null,
      supplier_id: sup ? sup.id : null,
      stock, price, mrp, expiry
    }).subscribe({
      next: () => {
        alert('Medicine added');
        form.reset();
        this.closeAddMedicineModal();
        this.loadMedicines();
      },
      error: err => alert('Failed to add medicine: ' + err.message),
      complete: () => this.addMedBusy.set(false)
    });
  }

  // ====== EDIT FLOW ======
  private toInputDateTime(iso?: string | null) {
    if (!iso) return null;
    const d = new Date(iso);
    if (isNaN(+d)) return null;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  private fromInputToISO(dt?: string | null) {
    if (!dt) return null;
    const d = new Date(dt);
    if (isNaN(+d)) return null;
    return d.toISOString();
  }

  editMedicine(id: number) {
    const med = this.medicines().find(m => Number(m.id) === Number(id));
    if (!med) return;

    this.editingId.set(Number(med.id));
    this.editForm.reset({
      name: med.name ?? '',
      barcode: med.barcode ?? null,
      batch: med.batch ?? null,
      stock: Number(med.stock ?? 0),
      expiry: this.toInputDateTime(med.expiry),
      mrp: med.mrp != null ? Number(med.mrp) : null,
      price: med.price != null ? Number(med.price) : null,
      location: (med as any).location ?? null,
      notes: (med as any).notes ?? null,
    });

    this.editOpen.set(true);
  }

  closeEdit() {
    this.editOpen.set(false);
    this.editingId.set(null);
    this.editForm.markAsPristine();
  }

  saveEditedMedicine() {
    if (this.editForm.invalid || this.editingId() == null) {
      this.editForm.markAllAsTouched();
      return;
    }

    const id = this.editingId()!;
    const v = this.editForm.value;

    const payload: Partial<MedicineDto> = {
      name: v.name ?? '',
      barcode: v.barcode ?? undefined,
      batch: v.batch ?? undefined,
      stock: v.stock != null ? Number(v.stock) : undefined,
      expiry: this.fromInputToISO(v.expiry) ?? undefined,
      mrp: v.mrp != null ? Number(v.mrp) : undefined,
      price: v.price != null ? Number(v.price) : undefined,
      ...(v.location != null ? { location: v.location } : {}),
      ...(v.notes != null ? { notes: v.notes } : {}),
    };

    this.api.updateMedicine(id, payload).subscribe({
      next: (updated) => {
        const list = this.medicines().map(m => Number(m.id) === Number(id) ? { ...m, ...updated } : m);
        this.medicines.set(list);
        this.closeEdit();
      },
      error: () => alert('Failed to update medicine. Please try again.'),
    });
  }

  deleteMedicine(id: number) {
    if (!confirm('Are you sure you want to delete this medicine?')) return;
    this.api.deleteMedicine(id).subscribe({
      next: () => { alert('Medicine deleted successfully!'); this.loadMedicines(); },
      error: err => alert('Failed to delete medicine: ' + err.message),
    });
  }

  scanBarcode() {
    if (!this.isBrowser) return;
    const term = prompt('Scan/Enter barcode:');
    if (!term) return;
    this.medicineSearch.set(term);
  }

  // ===== Patients (API-bound) =====
  openAddPatientModal() { this.addPatientOpen.set(true); }
  closeAddPatientModal() { this.addPatientOpen.set(false); }

  addPatient(form: HTMLFormElement) {
    const fd = new FormData(form);
    const patientName  = (fd.get('patientName') as string)?.trim();
    const contactNumber= (fd.get('phoneNumber') as string)?.trim();
    const dob          = (fd.get('dateOfBirth') as string) || null;
    const gender       = (fd.get('gender') as string) || null;
    const address      = (fd.get('address') as string) || null;
    const allergies    = (fd.get('allergies') as string) || null;

    if (!patientName || !contactNumber) { alert('Please provide Patient Name and Phone Number.'); return; }

    this.api.addPatient({
      patientName, contactNumber, dob, gender, address, allergies,
  last_visit: new Date().toISOString(),               // ✅ keep time + timezone
    }).subscribe({
      next: (res) => {
        alert(`Patient added! Assigned ID: ${res.patientId}`);
        // ✅ show in Recent Activity immediately
        this.pushActivity({ type: 'patient', title: `New patient registered - ${patientName}`, at: new Date().toISOString() });

        form.reset();
        this.closeAddPatientModal();
        this.loadPatients();
      },
      error: err => alert('Failed to add patient: ' + err.message),
    });
  }

  viewPatient(patientId: string) {
    const p = this.patients().find(x => x.patientId === patientId);
    if (p) {
      alert(`Patient Details:
Name: ${p.patientName}
Phone: ${p.contactNumber ?? 'N/A'}
Age: ${p.age ?? 'N/A'}
Allergies: ${p.allergies ?? 'None'}`);
    }
  }

  editPatient(_id: string) { alert('Edit patient UI not implemented yet.'); }

  // ===== Prescriptions (dummy) =====
  prescriptionItems: Array<{ id: number }> = [];
  addPrescriptionItem() { this.prescriptionItems.push({ id: Date.now() }); }
  removePrescriptionItem(idx: number) { this.prescriptionItems.splice(idx, 1); }
  validatePrescription() {
    if (this.prescriptionItems.length === 0) { alert('Please add at least one medicine to the prescription.'); return; }
    alert('Prescription Validation Results:\n\n✓ Dosage validation passed\n✓ Drug interaction check passed\n⚠ Patient allergy check: No known allergies');
  }

  // ===== Billing / POS =====
  searchMedicineForBilling(term: string) {
    if (!term || term.length < 2) return;
    const m = this.medicines().find(x =>
      x.name.toLowerCase().includes(term.toLowerCase()) || (x.barcode ?? '') === term
    );
    if (m && term.length > 3) {
      this.addToBill(m);
      this.medicineSearchBilling.set('');
    }
  }

  addToBill(med: MedicineDto) {
    if (!med || med.id == null) return;

    const id    = Number(med.id);
    const price = Number(med.mrp ?? med.price ?? 0);
    const stock = Number(med.stock ?? 0);
    if (!isFinite(price) || price <= 0) { alert(`No valid price for "${med.name}".`); return; }
    if (stock <= 0) { alert(`"${med.name}" is out of stock.`); return; }

    const items = this.billItems().slice();
    const idx = items.findIndex(i => Number(i.id) === id);

    if (idx > -1) {
      const nextQty = Math.min(items[idx].quantity + 1, stock);
      items[idx] = { ...items[idx], quantity: nextQty };
    } else {
      items.push({ id, name: med.name, price, quantity: 1 });
    }
    this.billItems.set(items);
  }

  updateQuantity(i: number, qtyStr: string) {
    const items = this.billItems().slice();
    const med = this.medicines().find(m => Number(m.id) === Number(items[i].id));
    const max = Number(med?.stock ?? 1);
    const qty = Math.max(1, Math.min(parseInt(qtyStr || '1', 10), max));
    items[i] = { ...items[i], quantity: qty };
    this.billItems.set(items);
  }

  removeFromBill(i: number) {
    const items = this.billItems();
    items.splice(i, 1);
    this.billItems.set([...items]);
  }

  scanBarcodeForBilling() {
    const code = prompt('Scan/Enter barcode:');
    if (!code) return;
    const med = this.medicines().find(m => (m.barcode ?? '') === code.trim());
    if (med) {
      this.addToBill(med);
      alert(`Scanned and added: ${med.name}`);
    } else {
      alert('Medicine not found in inventory');
    }
  }
  trackBill = (_: number, it: BillItem) => it.id;

  dedupeBill() {
    const map = new Map<number, BillItem>();
    for (const it of this.billItems()) {
      const id = Number(it.id);
      if (map.has(id)) {
        const cur = map.get(id)!;
        map.set(id, { ...cur, quantity: cur.quantity + it.quantity });
      } else {
        map.set(id, { id, name: it.name, price: Number(it.price), quantity: Number(it.quantity) || 1 });
      }
    }
    this.billItems.set([...map.values()]);
  }

  processSale() {
    if (this.billItems().length === 0) { alert('Please add items to the bill before processing.'); return; }

    this.api.checkoutSale({
      customer_name: this.customerName() || 'Walk-in Customer',
      customer_phone: this.customerPhone() || undefined,
      payment_mode: this.paymentMode(),
      discount_percent: this.discountPercent() || 0,
      items: this.billItems().map(i => ({
        medicine_id: i.id, name: i.name, price: i.price, quantity: i.quantity
      }))
    }).subscribe({
      next: (r) => {
        alert(`Sale processed!
Bill No: ${r.bill_no}
Subtotal: ₹${r.subtotal.toFixed(2)}
Discount: ₹${r.discount_amount.toFixed(2)}
GST: ₹${r.gst_amount.toFixed(2)}
Total: ₹${r.total.toFixed(2)}`);

        // ✅ show in Recent Activity immediately
        this.pushActivity({
          type: 'sale',
          title: `Sale completed - ₹${r.total.toLocaleString('en-IN')}`,
          at: new Date().toISOString()
        });

        this.loadMedicines();
        this.billItems.set([]);
        this.discountPercent.set(0);
        this.customerName.set('');
        this.customerPhone.set('');
      },
      error: err => alert('Failed to process sale: ' + err.message),
    });
  }

  // ===== Suppliers & PO =====
  openAddSupplierModal() { alert('Add Supplier modal would open here.'); }

  editSupplier(id: number) {
    const s = this.suppliers().find(x => x.id === id);
    if (s) alert(`Edit supplier UI not implemented yet for ${s.name}.`);
  }

  deleteSupplier(id: number) {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    this.api.deleteSupplier(id).subscribe({
      next: () => { alert('Supplier deleted successfully!'); this.loadSuppliers(); },
      error: err => alert('Failed to delete supplier: ' + err.message)
    });
  }

  createPurchaseOrder() {
    const supName = prompt('Supplier name (exact as in list):');
    const sup = this.suppliers().find(s => s.name === (supName || '').trim());
    if (!sup) { alert('Supplier not found.'); return; }
    const amount = Number(prompt('Amount (₹):') || '0');
    const date = prompt('Date (YYYY-MM-DD):') || new Date().toISOString().slice(0,10);
    this.api.createPurchaseOrder({ supplier_id: sup.id, amount, date, status: 'Pending' }).subscribe({
      next: r => { alert(`PO created: ${r.po_code}`); this.loadPOs(); },
      error: err => alert('Failed to create PO: ' + err.message),
    });
  }

  viewPO(id: number | string) {
    const po = this.purchaseOrders().find(p => String(p.id) === String(id));
    if (po) {
      alert(`Purchase Order Details:
PO: ${po.id}
Supplier: ${po.supplier}
Amount: ₹${po.amount.toLocaleString()}
Status: ${po.status}`);
    }
  }

  editPO(id: number | string) {
    const po = this.purchaseOrders().find(p => String(p.id) === String(id));
    if (po) alert(`Edit functionality for PO ${po.id} would be implemented here.`);
  }

  // ----- Reports -----
  activeReportHtml = signal<string | null>(null);
  generateSalesReport() {
    this.activeReportHtml.set(`
      <div class="mb-6">
        <h3 class="text-xl font-semibold mb-4">Sales Report</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div class="bg-blue-50 p-4 rounded-lg">
            <h4 class="font-semibold text-blue-800">Today's Sales</h4>
            <p class="text-2xl font-bold text-blue-600">₹${this.dashboardTodaySales().toLocaleString()}</p>
          </div>
          <div class="bg-purple-50 p-4 rounded-lg">
            <h4 class="font-semibold text-purple-800">This Month</h4>
            <p class="text-2xl font-bold text-purple-600">₹${this.dashboardMonthSales().toLocaleString()}</p>
          </div>
        </div>
      </div>
    `);
  }
  generateInventoryReport() {
    const totalItems = this.medicines().length;
    const totalValue = this.medicines().reduce((s, m) => s + (m.mrp ?? 0) * (m.stock ?? 0), 0);
    const low  = this.medicines().filter(m => (m.stock ?? 0) <= 10).length;
    const near = this.medicines().filter(m => this.daysToExpiry(m.expiry) <= 30).length;
    this.activeReportHtml.set(`
      <div class="mb-6">
        <h3 class="text-xl font-semibold mb-4">Inventory Report</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-red-50 p-4 rounded-lg">
            <h4 class="font-semibold text-red-800 mb-3">Low Stock Items</h4>
            <p class="text-red-600 font-semibold">${low}</p>
          </div>
          <div class="bg-orange-50 p-4 rounded-lg">
            <h4 class="font-semibold text-orange-800 mb-3">Near Expiry (30 days)</h4>
            <p class="text-orange-600 font-semibold">${near}</p>
          </div>
        </div>
        <div class="mt-6 bg-blue-50 p-4 rounded-lg">
          <h4 class="font-semibold text-blue-800 mb-3">Inventory Value</h4>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><p class="text-sm text-blue-600">Total Items</p><p class="text-xl font-bold text-blue-800">${totalItems}</p></div>
            <div><p class="text-sm text-blue-600">Total Value</p><p class="text-xl font-bold text-blue-800">₹${totalValue.toLocaleString()}</p></div>
            <div><p class="text-sm text-blue-600">Turnover Rate</p><p class="text-xl font-bold text-blue-800">—</p></div>
          </div>
        </div>
      </div>
    `);
  }
  generateExpiryReport() {
    const expired = this.medicines().filter(m => this.daysToExpiry(m.expiry) < 0);
    const near = this.medicines().filter(m => this.daysToExpiry(m.expiry) >= 0 && this.daysToExpiry(m.expiry) <= 30);
    this.activeReportHtml.set(`
      <div class="mb-6">
        <h3 class="text-xl font-semibold mb-4">Expiry Report</h3>
        <p class="mb-2">Expired items: ${expired.length}</p>
        <p>Near-expiry (≤30 days): ${near.length}</p>
      </div>
    `);
  }

  // ---- Upload handler (still mock) ----
  onPrescriptionUpload() { alert('Prescription image uploaded! (OCR not implemented)'); }

  // ---- Modal wrappers ----
  addMedicineFromForm(ev: Event) { ev.preventDefault(); if (this.addMedBusy()) return; this.addMedBusy.set(true); this.addMedicine(ev.target as HTMLFormElement); }
  addPatientFromForm(ev: Event) { ev.preventDefault(); this.addPatient(ev.target as HTMLFormElement); }

  // ---- Billing helpers ----
  billingSearch() { return this.medicineSearchBilling(); }
  subtotal() { return this.billSubtotal(); }
  discountAmount() { return this.billDiscountAmt(); }
  gstAmount() { return this.billGstAmt(); }
  totalAmount() { return this.billTotal(); }

  generateRegulatoryReport(type: 'monthly' | 'audit') {
    if (type === 'monthly') {
      alert('Monthly Drug Control Report generated successfully!\n\nThis report includes:\n- Controlled substance dispensing log\n- Inventory movements\n- Prescription records\n- Compliance status\n\nReport ready for submission to Drug Control Department.');
    } else {
      alert('Audit Trail Report generated successfully!\n\nThis includes:\n- All transaction logs\n- User activity\n- Inventory changes\n- Access logs\n- Data integrity verification\n\nReport ready for audit.');
    }
  }

  // ===== Billing search result box =====
  billingResults = signal<MedicineDto[]>([]);
  billingResultsOpen = signal(false);
  private billingSearchTimer?: any;

  openBillingResults() { this.billingResultsOpen.set(true); }
  closeBillingResultsSoon() { setTimeout(() => this.billingResultsOpen.set(false), 120); }

  // for *ngFor trackBy
  trackMed = (_: number, m: MedicineDto) => m.id;

  onBillingSearchChange(term: string) {
    if (!term || term.trim().length < 2) { this.billingResults.set([]); return; }
    this.billingResultsOpen.set(true);
    if (this.billingSearchTimer) clearTimeout(this.billingSearchTimer);
    this.billingSearchTimer = setTimeout(() => {
      this.api.getMedicines(term.trim()).subscribe({
        next: rows => this.billingResults.set(rows),
        error: () => this.billingResults.set([])
      });
    }, 250);
  }

  /** Add picked medicine to bill and reset UI */
  pickFromResults(m: MedicineDto, inputEl: HTMLInputElement) {
    if ((m.stock ?? 0) <= 0) { alert(`"${m.name}" is out of stock.`); return; }
    this.addToBill(m);
    inputEl.value = '';
    this.billingResults.set([]);
    this.billingResultsOpen.set(false);
  }

  addMedBusy = signal(false);

  @ViewChild('billToPrint', { static: false })
  billToPrint!: ElementRef<HTMLDivElement>;

  billMode = signal<'receipt80' | 'a5'>('receipt80');
  invoiceNo = signal<string>('PCP' + Date.now());
  billDate = signal<Date>(new Date());

  private invoiceCss = `
    @page { size: A5 portrait; margin: 8mm; }
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial; color:#0f172a; }
    .card{ border:1px solid #e5e7eb; border-radius:12px; padding:12px; }
    .bill-preview{ font-size:12px; width:148mm; margin:0; }
    .bill-head{ display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px dashed #cbd5e1; padding-bottom:6px; }
    .brand{ display:flex; gap:8px; align-items:center; }
    .brand h2{ margin:0; font-size:18px; }
    .brand small{ color:#64748b; }
    .meta{ text-align:right; font-size:12px; color:#334155; }
    .org,.cust{ font-size:12px; color:#475569; margin-top:6px; }
    .cust{ border-top:1px dashed #e2e8f0; padding-top:6px; }
    table{ width:100%; border-collapse:collapse; margin-top:8px; }
    thead th{ text-transform:uppercase; font-weight:700; color:#475569; border-bottom:1px solid #e2e8f0; padding:6px 4px; }
    td{ padding:6px 4px; border-bottom:1px dashed #e5e7eb; }
    tfoot td{ padding:6px 4px; }
    .ta-r{text-align:right}.ta-c{text-align:center}
    .w-12{width:12mm}.w-20{width:20mm}.w-24{width:24mm}.w-48{width:48mm}
    .footer{ text-align:center; margin-top:8px; color:#334155; font-size:11px; }
    .cut-line{ margin-top:6px; border-top:1px dashed #94a3b8; }
    .cut-line span{ background:#fff; padding:0 6px; position:relative; top:-10px; color:#64748b; }
    .print-only{ display:block !important; }
  `;

  printBill(mode: 'receipt80' | 'a5' = 'a5') {
    if (!this.billItems().length) { alert('No items to print.'); return; }

    const prevMode = this.billMode();
    this.billMode.set(mode);

    setTimeout(() => {
      const el = this.billToPrint?.nativeElement;
      if (!el) { window.print(); return; }

      const html = el.outerHTML;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || (iframe.contentWindow as any)?.document;
      if (!doc) { this.billMode.set(prevMode); window.print(); return; }

      doc.open();
      doc.write(`
        <html>
          <head>
            <title>Invoice</title>
            <meta charset="utf-8" />
            <style>${this.invoiceCss}</style>
          </head>
          <body>${html}</body>
        </html>
      `);
      doc.close();

      const cleanup = () => {
        setTimeout(() => {
          try { document.body.removeChild(iframe); } catch {}
          this.billMode.set(prevMode);
        }, 200);
      };

      iframe.onload = () => {
        try { (iframe.contentWindow as any)?.focus(); (iframe.contentWindow as any)?.print(); }
        finally { cleanup(); }
      };

      setTimeout(() => {
        try { (iframe.contentWindow as any)?.focus(); (iframe.contentWindow as any)?.print(); }
        finally { cleanup(); }
      }, 300);
    }, 0);
  }

  applyMedicineUpdate(m: MedicineDto) {
    const list = this.medicines().map(x => Number(x.id) === Number(m.id) ? { ...x, ...m } : x);
    this.medicines.set(list);
    this.closeEdit();
  }

  // --- Dashboard metrics ---
  totalInventoryUnits = computed(() =>
    this.medicines().reduce((sum, m) => sum + (Number(m.stock) || 0), 0)
  );
  nearExpiryCount = computed(() =>
    this.medicines().filter(m => this.daysToExpiry(m.expiry) <= 30).length
  );
activePatientsCount = computed(() => {
  const list = this.patients();
  const today = new Date();
  return list.filter(p => {
    const lv = (p as any).last_visit;
    if (!lv) return false;
    const d = new Date(lv.length === 10 ? lv + 'T00:00:00' : lv); // handle date-only strings
    return !isNaN(+d) && this.daysBetween(d, today) <= 30;
  }).length;
});

    goToSalesReports() {
    this.router.navigate(['/salereports']);
  }

  private daysBetween(a: Date, b: Date) {
  return Math.floor((+b - +a) / (1000 * 60 * 60 * 24));
}


}
