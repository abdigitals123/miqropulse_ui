// src/app/login/salecomponent/salecomponent.component.ts
import { Component, computed, signal, ElementRef, ViewChild, Inject, PLATFORM_ID, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ServerService, MedicineDto } from '../server.service';

type SectionId = 'billing';
type Gender = '' | 'male' | 'female' | 'other' | 'na';

interface BillItem {
  id: number;
  name: string;
  price: number;      // unit price BEFORE discount
  quantity: number;
  stock: number;
  disc?: number;      // per-line discount percent (0-100)
  compound?: string | null;
}

@Component({
  selector: 'app-salecomponent',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './salecomponent.component.html',
  styleUrls: ['./salecomponent.component.css']
})
export class SalecomponentComponent {
  constructor(
    private api: ServerService,
    @Inject(PLATFORM_ID) platformId: Object
  ) { this.isBrowser = isPlatformBrowser(platformId); }

  // ── UI state
  isBrowser = false;
  currentSection = signal<SectionId>('billing');
  branchName = 'Main Branch';
  showCompound = signal(true);

  // ── Customer / patient state
  customerName = signal('');
  customerPhone = signal('');
  gender = signal<Gender>('');
  /** optional manual entry */
  patientId = signal<string>('');

  paymentMode = signal<'cash' | 'upi' | 'card' | 'insurance'>('cash');

  // Existing / legacy ID lookup (Lab / Pharmacy / Global)
  existingId = '';
  resolvedGlobalId: string | null = null;
  resolvedPatientName = '';

  onExistingIdChange(v: string) { this.existingId = (v ?? '').trim(); }

  /** Accept both shapes: plain patient row OR UnifiedPatient */
  private adaptUnified(u: any) {
    const patient = u?.patient ?? u ?? {};
    const global  = u?.global_id ?? patient?.global_id ?? null;

    this.resolvedGlobalId    = global;
    this.resolvedPatientName = patient?.patientName ?? '';

    if (!this.customerName()) this.customerName.set(this.normalizeName(this.resolvedPatientName));
    if (patient?.contactNumber && !this.customerPhone()) {
      this.customerPhone.set(String(patient.contactNumber));
    }
    if (patient?.gender && !this.gender()) {
      const g = String(patient.gender).toLowerCase();
      if (g === 'male' || g === 'female' || g === 'other' || g === 'na') {
        this.gender.set(g as Gender);
      }
    }
  }

  loadPatient() {
    const key = (this.existingId || '').trim();
    if (!key) return;

    this.resolvedGlobalId = null;
    this.resolvedPatientName = '';

    // Service now calls /api/patients/lookup/:idOrLegacy
    this.api.getUnifiedPatient(key).subscribe({
      next: (u: any) => this.adaptUnified(u),
      error: () => alert('ID not found in Lab/Pharmacy/Patients')
    });
  }

  // mark-as-touched flags
  nameTouched  = signal(false);
  phoneTouched = signal(false);

  // ── Validation helpers
  private nameAllowedRe = /^[A-Za-z][A-Za-z .'-]*[A-Za-z]$/;
  private indianPhoneRe = /^[6-9]\d{9}$/;

  private normalizeName(raw: string) {
    return (raw || '').replace(/\s+/g, ' ').trim();
  }
  setCustomerName(raw: string) {
    this.customerName.set(this.normalizeName(raw));
  }
  setCustomerPhone(raw: string) {
    let d = (raw || '').replace(/\D+/g, '');
    if (d.startsWith('0091')) d = d.slice(4);
    else if (d.startsWith('91') && d.length > 10) d = d.slice(-10);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    d = d.slice(0, 10);
    this.customerPhone.set(d);
  }

  nameError = computed(() => {
    const v = this.customerName();
    if (!v) return 'Customer name is required.';
    if (v.length < 3) return 'Enter at least 3 letters.';
    if (/\d/.test(v)) return 'Numbers are not allowed in the name.';
    if (!this.nameAllowedRe.test(v)) return 'Only letters, spaces, dot (.), apostrophe (\') and hyphen (-) are allowed.';
    return null;
  });

  phoneError = computed(() => {
    const v = this.customerPhone();
    if (!v) return 'Phone number is required.';
    if (v.length !== 10) return 'Enter a 10-digit mobile number.';
    if (!this.indianPhoneRe.test(v)) return 'Mobile must start with 6–9.';
    return null;
  });

  // ── Items
  billItems = signal<BillItem[]>([]);

  // ------------ DISCOUNT / TAXES (AUTO overall %) ------------
  /** ⚠️ Keep this signal bound to the input; we auto-sync it from line discounts. */
  discountPercent = signal(0);
  sgstPercent = signal(6);
  cgstPercent = signal(6);

  /** Sum BEFORE any per-line discount = Σ price × qty */
  itemsGrossBeforeDiscount = computed(() =>
    this.billItems().reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 0), 0)
  );

  /** One line AFTER its own discount */
// was: private lineTotal(it: BillItem): number {
lineTotal(it: BillItem): number {
  const price = Number(it.price) || 0;
  const qty   = Number(it.quantity) || 0;
  const d     = Math.min(Math.max(Number(it.disc) || 0, 0), 100);
  const gross = price * qty;
  return gross - gross * (d / 100);
}


  /** Σ AFTER per-line discount */
  itemsSubtotal = computed(() =>
    this.billItems().reduce((s, i) => s + this.lineTotal(i), 0)
  );

  /** The amount discounted by the per-line “Disc %” */
  autoOverallDiscAmt = computed(() =>
    Math.max(0, this.itemsGrossBeforeDiscount() - this.itemsSubtotal())
  );

  /** The overall % explained by line discounts (weighted average) */
  autoOverallDiscPct = computed(() => {
    const gross = this.itemsGrossBeforeDiscount();
    if (gross <= 0) return 0;
    return this.round2((this.autoOverallDiscAmt() / gross) * 100);
  });

  /** 👉 Auto-sync the input field with the computed overall % */
  private _syncOverallPct = effect(() => {
    this.discountPercent.set(this.autoOverallDiscPct());
  });

  /** Show amount under "Overall Discount" line in summary (just for display) */
  billDiscountAmt = computed(() => this.autoOverallDiscAmt());

  /** Subtotal used for tax is the net AFTER per-line discounts (don’t subtract again) */
  billSubtotal = computed(() => this.itemsSubtotal());

  sgstAmt = computed(() => this.billSubtotal() * ((this.sgstPercent() || 0) / 100));
  cgstAmt = computed(() => this.billSubtotal() * ((this.cgstPercent() || 0) / 100));
  billTotal = computed(() => this.billSubtotal() + this.sgstAmt() + this.cgstAmt());

  hasItems   = computed(() => this.billItems().length > 0);
  canProcess = computed(() =>
    this.hasItems() && !this.nameError() && !this.phoneError()
  );

  clampPercent(which: 'discount'|'sgst'|'cgst', raw: any) {
    let v = Number(raw);
    if (!isFinite(v)) v = 0;
    v = Math.min(100, Math.max(0, v));

    // We keep SGST/CGST editable.
    // For 'discount', we simply update the signal (the effect will keep it in sync anyway).
    if (which === 'discount') this.discountPercent.set(v);
    else if (which === 'sgst') this.sgstPercent.set(v);
    else this.cgstPercent.set(v);
  }

  daysToExpiry(expiry?: string | null): number {
    if (!expiry) return 9999;
    const d = new Date(expiry);
    if (isNaN(+d)) return 9999;
    const today = new Date();
    return Math.ceil((+d - +today) / (1000 * 60 * 60 * 24));
  }

  // ── Search & add
  billingResults = signal<MedicineDto[]>([]);
  billingResultsOpen = signal(false);
  private billingSearchTimer?: any;

  openBillingResults() { this.billingResultsOpen.set(true); }
  closeBillingResultsSoon() { setTimeout(() => this.billingResultsOpen.set(false), 120); }

  onBillingSearchChange(term: string) {
    if (!term || term.trim().length < 2) { this.billingResults.set([]); return; }
    this.billingResultsOpen.set(true);
    if (this.billingSearchTimer) clearTimeout(this.billingSearchTimer);
    this.billingSearchTimer = setTimeout(() => {
      this.api.getMedicines(term.trim()).subscribe({
        next: rows => this.billingResults.set(rows ?? []),
        error: () => this.billingResults.set([])
      });
    }, 250);
  }

  pickFromResults(m: MedicineDto, inputEl: HTMLInputElement) {
    if ((m.stock ?? 0) <= 0) { alert(`"${m.name}" is out of stock.`); return; }
    this.addToBill(m);
    inputEl.value = '';
    this.billingResults.set([]);
    this.billingResultsOpen.set(false);
  }

  addToBill(m: MedicineDto) {
    const id = Number(m.id);
    const price = Number(m.mrp ?? m.price ?? 0);
    const stock = Number(m.stock ?? 0);
    if (!isFinite(price) || price <= 0) { alert(`No valid price for "${m.name}".`); return; }
    if (stock <= 0) { alert(`"${m.name}" is out of stock.`); return; }

    const compound =
      (m as any).generic_name ??
      (m as any).composition ??
      (m as any).compound ??
      null;

    const items = this.billItems().slice();
    const idx = items.findIndex(i => i.id === id);
    if (idx > -1) {
      const nextQty = Math.min(items[idx].quantity + 1, stock);
      items[idx] = { ...items[idx], quantity: nextQty };
    } else {
      items.push({ id, name: m.name, price, quantity: 1, stock, disc: 0, compound });
    }
    this.billItems.set(items);
  }

  updateQuantity(i: number, qtyStr: string) {
    const items = this.billItems().slice();
    const max = items[i].stock || 1;
    const qty = Math.max(1, Math.min(parseInt(qtyStr || '1', 10), max));
    items[i] = { ...items[i], quantity: qty };
    this.billItems.set(items);
  }

  updateItemDiscount(i: number, discStr: string) {
    const items = this.billItems().slice();
    let d = parseFloat(discStr || '0');
    if (!isFinite(d)) d = 0;
    d = Math.max(0, Math.min(100, d));
    items[i] = { ...items[i], disc: d };
    this.billItems.set(items);
  }

  removeFromBill(i: number) {
    const items = this.billItems().slice();
    items.splice(i, 1);
    this.billItems.set(items);
  }

  scanBarcodeForBilling() {
    const code = prompt('Scan/Enter barcode:');
    if (!code) return;
    this.api.getMedicines(code.trim()).subscribe({
      next: rows => {
        const exact = (rows || []).find(r => (r.barcode ?? '') === code.trim());
        if (exact) { this.addToBill(exact); alert(`Added: ${exact.name}`); }
        else alert('Medicine not found');
      },
      error: () => alert('Lookup failed')
    });
  }

  trackBill = (_: number, it: BillItem) => it.id;

  // ── Checkout
  processSale() {
    if (!this.hasItems())          { alert('Please add at least one item to the bill.'); return; }
    if (this.nameError())          { this.nameTouched.set(true);  alert(this.nameError()!);  return; }
    if (this.phoneError())         { this.phoneTouched.set(true); alert(this.phoneError()!); return; }

    const patientIdToSend =
      this.resolvedGlobalId ||
      this.existingId ||
      this.ensure12(this.patientId());

    const payload = {
      customer_name: this.customerName() || 'Walk-in Customer',
      customer_phone: this.customerPhone(),
      customer_gender: this.gender(),
      patientId: patientIdToSend,
      payment_mode: this.paymentMode(),
      // send the auto overall % for record
      discount_percent: this.discountPercent() || 0,
      sgst_percent: this.sgstPercent(),
      cgst_percent: this.cgstPercent(),
      items: this.billItems().map(i => ({
        medicine_id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        discount_percent: i.disc || 0
      }))
    };

    this.api.checkoutSale(payload as any).subscribe({
      next: (r) => {
        const subtotalNum = Number((r as any).subtotal ?? this.billSubtotal());
        const gstApi = (r as any).gst_amount;
        const sgstNum = Number((r as any).sgst_amount ?? (typeof gstApi === 'number' ? gstApi / 2 : this.sgstAmt()));
        const cgstNum = Number((r as any).cgst_amount ?? (typeof gstApi === 'number' ? gstApi / 2 : this.cgstAmt()));
        const totalNum = Number((r as any).total ?? this.billTotal());

        alert(`Sale processed!
Bill No: ${(r as any).bill_no}
Subtotal: ₹${subtotalNum.toFixed(2)}
SGST: ₹${sgstNum.toFixed(2)}
CGST: ₹${cgstNum.toFixed(2)}
Total: ₹${totalNum.toFixed(2)}`);

        // reset
        this.billItems.set([]);
        this.discountPercent.set(0);
        this.customerName.set('');
        this.customerPhone.set('');
        this.gender.set('');
        this.existingId = '';
        this.resolvedGlobalId = null;
        this.resolvedPatientName = '';
        this.nameTouched.set(false);
        this.phoneTouched.set(false);
      },
      error: err => alert('Failed to process sale: ' + (err?.error?.error || err?.message || 'Unknown error')),
    });
  }

  @ViewChild('billToPrint', { static: false }) billToPrint!: ElementRef<HTMLDivElement>;
  billMode = signal<'receipt80' | 'a5'>('a5');
  invoiceNo = signal<string>('PCP' + Date.now());
  billDate = signal<Date>(new Date());
  private printing = false;

  private ensure12(s: string): string {
    const cleaned = (s ?? '').toString().trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const base = cleaned || 'WALKIN';
    return (base + '000000000000').slice(0, 12);
  }

  private cloneStyles(intoDoc: Document) {
    const head = intoDoc.head;
    const nodes = document.querySelectorAll('link[rel="stylesheet"], style');
    nodes.forEach(n => head.appendChild(n.cloneNode(true)));
  }

  printBill(mode: 'receipt80' | 'a5' = 'a5') {
    if (!this.billItems().length) { alert('No items to print.'); return; }
    if (this.printing) return;
    this.printing = true;

    const prevMode = this.billMode();
    this.billMode.set(mode);

    document.querySelectorAll('iframe[data-bill-print="1"]').forEach(n => n.parentElement?.removeChild(n));

    setTimeout(() => {
      const el = this.billToPrint?.nativeElement;
      const html = el?.outerHTML ?? '';

      const iframe = document.createElement('iframe');
      iframe.setAttribute('data-bill-print', '1');
      Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || (iframe.contentWindow as any)?.document;
      if (!doc) { this.billMode.set(prevMode); this.printing = false; return; }

      doc.open();
      doc.write(`
        <html>
          <head><meta charset="utf-8" /><title>Invoice</title></head>
          <body>${html}</body>
        </html>
      `);
      doc.close();

      this.cloneStyles(doc);

      const win = iframe.contentWindow as Window;

      const cleanup = () => {
        if (!this.printing) return;
        this.printing = false;
        try { win.removeEventListener('afterprint', cleanup as any); } catch {}
        try { document.body.removeChild(iframe); } catch {}
        this.billMode.set(prevMode);
      };

      win.addEventListener('afterprint', cleanup as any);
      setTimeout(() => cleanup(), 2500);

      setTimeout(() => {
        try { win.focus(); win.print(); } catch { cleanup(); }
      }, 50);
    }, 0);
  }

  // -------------- helpers --------------
  private round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }
}
