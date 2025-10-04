// src/app/login/sales-reports/sales-reports.component.ts
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ServerService, MedicineDto } from '../server.service';
import { InventoryRow } from '../inventory-row';

type Period = 'today' | 'month';
type ActiveReport = 'none' | 'sales' | 'inventory' | 'expiry';
type ExpiryTab = 'expired' | 'near';

export interface SalesAnalytics {
  totalSalesAmount: number;
  salesExcludingTax: number;
  totalDiscount: number;
  totalTaxCollected: number;
  totalPurchaseValue: number;
  grossProfitAmount: number;
  grossProfitMarginPct: number;
  netProfitAmount: number;
  netProfitMarginPct: number;
}

interface ExpiryViewRow {
  id?: number | string;
  name: string;
  batch_no?: string;
  expiry_date?: string | Date | null;
  quantity: number;
  mrp: number;
  purchase_price: number;
  daysLeft: number;
  strength?: string;
}

interface SupplierRow {
  supplier: string;
  skus: number;
  stock: number;
  mrpValue: number;
  costValue: number;
}

interface CatCoRow {
  category: string;
  company: string;
  skus: number;
  stock: number;
  mrpValue: number;
  costValue: number;
}

interface SupplierDetailRow {
  id?: number | string;
  name: string;
  generic: string;
  batch: string;
  expiry?: string | Date | null;
  daysLeft: number;
  qty: number;
  purchase: number; // Purchase Price (₹)
  gstPct: number;   // GST (CGST+SGST) %
  mrp: number;      // MRP (₹)
  company?: string;
  category?: string;
  supplier?: string;
}

@Component({
  selector: 'app-sales-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sales-reports.component.html',
  styleUrl: './sales-reports.component.css',
})
export class SalesReportsComponent implements OnInit {
  branchName = 'Main Branch';
  userDisplay = 'Dr. Pharmacist';

  currentSection = signal<'reports'>('reports');

  dashboardTodaySales = signal(0);
  dashboardMonthSales = signal(0);

  medicines = signal<MedicineDto[]>([]);

  saToday = signal<SalesAnalytics | null>(null);
  saMonth = signal<SalesAnalytics | null>(null);

  private monthsInput = signal<number>(2);
  private thresholdInput = signal<number>(0);

  get months() { return this.monthsInput(); }
  set months(v: number) { this.monthsInput.set(Math.max(1, Number(v || 1))); }

  get threshold() { return this.thresholdInput(); }
  set threshold(v: number) { this.thresholdInput.set(Math.max(0, Number(v || 0))); }

  lowStock = signal<InventoryRow[]>([]);
  nearExpiry = signal<InventoryRow[]>([]);
  expired = signal<InventoryRow[]>([]);
  loadingInv = signal(false);
  invError = signal<string | null>(null);

  activeReport = signal<ActiveReport>('none');

  // drill-down state for supplier
  selectedSupplier = signal<string | null>(null);

  constructor(private api: ServerService) {}

  ngOnInit(): void {
    this.loadDashboard();
    this.loadMedicines();
    this.fetchAnalytics('today');
    this.fetchAnalytics('month');
    this.loadInventoryReports();
  }

  /* ---------------- Utilities ---------------- */
  private toNum(v: any): number { const n = Number(v); return Number.isFinite(n) ? n : 0; }
  private pickStr(...vals: any[]): string {
    for (const v of vals) if (typeof v === 'string' && v.trim()) return v.trim();
    return '—';
  }
  private firstPos(...vals: any[]): number | null {
    for (const v of vals) { const n = Number(v); if (Number.isFinite(n) && n > 0) return n; }
    return null;
  }

  /** Return the first usable string or undefined; rejects "=", "-", "--", blanks, etc. */
  private firstCleanLabel(...vals: any[]): string | undefined {
    for (const v of vals) {
      const s = String(v ?? '').trim();
      if (!s) continue;
      const t = s.replace(/\s+/g, ' ');
      if (t === '=' || t === '-' || t === '--' || t.toLowerCase() === 'n/a') continue;
      return t;
    }
    return undefined;
  }

  /* ---------------- Sales/dashboard ---------------- */
  private loadDashboard() {
    this.api.getSalesSummary().subscribe({
      next: s => {
        this.dashboardTodaySales.set(Number(s?.today || 0));
        this.dashboardMonthSales.set(Number(s?.month || 0));
      },
      error: () => {
        this.dashboardTodaySales.set(0);
        this.dashboardMonthSales.set(0);
      },
    });
  }

  private loadMedicines(q = '') {
    this.api.getMedicines(q).subscribe({
      next: rows =>
        this.medicines.set((rows || []).map(r => ({
          ...r,
          mrp: Number((r as any).mrp ?? 0),
          price: Number((r as any).price ?? 0),
          purchase_price: Number((r as any).purchase_price ?? (r as any).price ?? 0),
          stock: Number((r as any).stock ?? 0),
        })) as any),
      error: () => this.medicines.set([]),
    });
  }

  private fetchAnalytics(period: Period) {
    const set = (o: SalesAnalytics) => (period === 'today' ? this.saToday.set(o) : this.saMonth.set(o));
    this.api.getSalesAnalytics(period).subscribe({
      next: (resp: any) => {
        if (resp && typeof resp === 'object' && 'totalSalesAmount' in resp) {
          set(this.fixAnalytics(resp as SalesAnalytics));
        } else if (Array.isArray(resp)) {
          set(this.computeAnalyticsFromInvoices(resp));
        } else {
          set(this.zeroAnalytics());
        }
      },
      error: () => set(this.zeroAnalytics()),
    });
  }

  private zeroAnalytics(): SalesAnalytics {
    return {
      totalSalesAmount: 0, salesExcludingTax: 0, totalDiscount: 0, totalTaxCollected: 0,
      totalPurchaseValue: 0, grossProfitAmount: 0, grossProfitMarginPct: 0,
      netProfitAmount: 0, netProfitMarginPct: 0,
    };
  }

  private fixAnalytics(a: SalesAnalytics): SalesAnalytics {
    const salesExTax = Number(a.salesExcludingTax || 0);
    const gp = Number(a.grossProfitAmount || (salesExTax - Number(a.totalPurchaseValue || 0)));
    const gpm = salesExTax > 0 ? (gp / salesExTax) * 100 : 0;
    return {
      totalSalesAmount: Number(a.totalSalesAmount || 0),
      salesExcludingTax: salesExTax,
      totalDiscount: Number(a.totalDiscount || 0),
      totalTaxCollected: Number(a.totalTaxCollected || 0),
      totalPurchaseValue: Number(a.totalPurchaseValue || 0),
      grossProfitAmount: gp,
      grossProfitMarginPct: Number.isFinite(a.grossProfitMarginPct) ? a.grossProfitMarginPct : gpm,
      netProfitAmount: Number(a.netProfitAmount ?? gp),
      netProfitMarginPct: Number.isFinite(a.netProfitMarginPct) ? a.netProfitMarginPct : gpm,
    };
  }

  private computeAnalyticsFromInvoices(invoices: any[]): SalesAnalytics {
    let grossBeforeDisc = 0, totalDiscount = 0, taxCollected = 0, purchaseValue = 0;

    for (const inv of invoices) {
      const items = Array.isArray(inv?.items) ? inv.items : [];
      for (const it of items) {
        const qty  = Number(it.qty ?? it.quantity ?? 0);
        const sell = Number(it.price ?? it.unit_price ?? 0);
        const buy  = Number(it.purchase_price ?? it.cost ?? 0);
        const dPct = Number(it.discount_pct ?? it.discPct ?? 0);
        const sgst = Number(it.sgst_percent ?? it.sgstPct ?? 0);
        const cgst = Number(it.cgst_percent ?? it.cgstPct ?? 0);

        const lineGross = qty * sell;
        const lineDisc  = lineGross * (dPct / 100);
        const lineNet   = lineGross - lineDisc;
        the_lineTax: {
          // keep name stable if you pasted over; value used right away
        }
        const lineTax   = lineNet * ((sgst + cgst) / 100);

        grossBeforeDisc += lineGross;
        totalDiscount   += lineDisc;
        taxCollected    += lineTax;
        purchaseValue   += qty * buy;
      }
    }

    const salesExTax = grossBeforeDisc - totalDiscount;
    const totalSales = salesExTax + taxCollected;
    const gp = salesExTax - purchaseValue;
    const gpm = salesExTax > 0 ? (gp / salesExTax) * 100 : 0;

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    return {
      totalSalesAmount: round2(totalSales),
      salesExcludingTax: round2(salesExTax),
      totalDiscount: round2(totalDiscount),
      totalTaxCollected: round2(taxCollected),
      totalPurchaseValue: round2(purchaseValue),
      grossProfitAmount: round2(gp),
      grossProfitMarginPct: round2(gpm),
      netProfitAmount: round2(gp),
      netProfitMarginPct: round2(gpm),
    };
  }

  /* ---------------- Inventory loads ---------------- */
  loadInventoryReports() {
    this.loadingInv.set(true);
    this.invError.set(null);

    const months = this.monthsInput();
    const threshold = this.thresholdInput();

    this.api.getLowStock(threshold).subscribe({
      next: rows => this.lowStock.set(rows || []),
      error: err => this.invError.set('Failed to load Low Stock: ' + (err?.message || ''))
    });

    this.api.getNearExpiry(months).subscribe({
      next: rows => this.nearExpiry.set(rows || []),
      error: err => this.invError.set('Failed to load Near Expiry: ' + (err?.message || ''))
    });

    this.api.getExpired().subscribe({
      next: rows => this.expired.set(rows || []),
      error: err => this.invError.set('Failed to load Expired: ' + (err?.message || ''))
    });

    setTimeout(() => this.loadingInv.set(false), 0);
  }

  /* ---------------- Template helpers ---------------- */
  money(v?: number) { return `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`; }
  pct(v?: number) { return `${Number(v || 0).toFixed(2)}%`; }

  // Format dates consistently: dd-MMM-yyyy (UTC)
  private fmtDateUTC(d: any): string {
    const dt = new Date(d);
    if (isNaN(+dt)) return '';
    const day = String(dt.getUTCDate()).padStart(2, '0');
    const mon = dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const yr  = dt.getUTCFullYear();
    return `${day}-${mon}-${yr}`;
  }
  // For templates
  formatExpiry(v: any): string { return v ? this.fmtDateUTC(v) : '—'; }

  get meds() { return this.medicines() ?? []; }
  get lowRows() { return this.lowStock(); }
  get nearRows() { return this.nearExpiry(); }
  get expiredRows() { return this.expired(); }

  totalMrpValue(): number {
    return this.medicines().reduce((s, m) =>
      s + (Number((m as any).mrp) || 0) * (Number((m as any).stock) || 0), 0);
  }

  daysLabel(row: any): string | number {
    const left = row && row.days_left;
    const over = row && row.days_over;
    return (left !== undefined && left !== null) ? left
         : (over !== undefined && over !== null) ? over
         : '-';
  }

  byIdx(i: number) { return i; }

  /* ---------------- Expiry report mapping & totals ---------------- */
  private findInMedicines(r: any) {
    const meds = this.medicines?.() ?? [];
    const id    = r?.id ?? r?.medicine_id ?? null;
    const name  = (r?.name ?? '').toLowerCase();
    const batch = (r?.batch_no ?? r?.batch ?? '').toLowerCase();

    if (id != null) {
      const m = meds.find((x: any) => (x?.id ?? x?.medicine_id) === id);
      if (m) return m;
    }
    return meds.find((x: any) =>
      (String(x?.name ?? '').toLowerCase() === name) &&
      (String(x?.batch ?? x?.batch_no ?? '').toLowerCase() === batch)
    );
  }

  purchaseOf(r: any): number {
    const direct = this.firstPos(
      r?.purchase_price, r?.purchasePrice, r?.buy_price,
      r?.buyPrice, r?.cost_price, r?.costPrice, r?.cost, r?.pp
    );
    if (direct != null) return direct;

    const m = this.findInMedicines(r);
    if (m) {
      const fromMed = this.firstPos(
        (m as any).purchase_price, (m as any).purchasePrice,
        (m as any).buy_price, (m as any).cost_price,
        (m as any).cost, (m as any).price
      );
      if (fromMed != null) return fromMed;
    }
    return 0;
  }

  mrpOf(r: any): number {
    const direct = this.firstPos(r?.mrp, r?.sale_price, r?.salePrice, r?.price);
    if (direct != null) return direct;

    const m = this.findInMedicines(r);
    if (m) {
      const fromMed = this.firstPos((m as any).mrp, (m as any).sale_price, (m as any).price);
      if (fromMed != null) return fromMed;
    }
    return 0;
  }

  costLookup = computed(() => {
    const map = new Map<string, { mrp: number; purchase: number }>();
    for (const m of this.medicines() || []) {
      const id    = (m as any).id ?? '';
      const name  = ((m as any).name ?? '').toLowerCase();
      const batch = ((m as any).batch ?? (m as any).batch_no ?? '').toLowerCase();

      const key1 = `${id}|${name}|${batch}`;
      const key2 = `|${name}|${batch}`;

      const mrp = this.toNum((m as any).mrp ?? (m as any).price ?? (m as any).sale_price);
      const purchase = this.toNum((m as any).purchase_price ?? (m as any).cost ?? (m as any).buy_price);

      map.set(key1, { mrp, purchase });
      map.set(key2, { mrp, purchase });
    }
    return map;
  });

  private mapExpiryRow(r: any): ExpiryViewRow {
    const qty = this.toNum(r?.quantity ?? r?.qty ?? r?.stock);

    const id    = r?.id ?? r?.medicine_id ?? '';
       const name  = (r?.name ?? '').toLowerCase();
    const batch = (r?.batch_no ?? r?.batch ?? '').toLowerCase();

    const k1 = `${id}|${name}|${batch}`;
    const k2 = `|${name}|${batch}`;
    const fallback = this.costLookup().get(k1) ?? this.costLookup().get(k2);

    const mrp = this.toNum(r?.mrp ?? r?.sale_price ?? r?.salePrice ?? r?.price ?? fallback?.mrp);
    const purchase = this.toNum(
      r?.purchase_price ?? r?.purchasePrice ?? r?.buy_price ??
      r?.buyPrice ?? r?.cost_price ?? r?.costPrice ?? r?.cost ??
      r?.pp ?? fallback?.purchase
    );

    let daysLeft: number | undefined;
    if (r?.days_left != null) daysLeft = this.toNum(r.days_left);
    else if (r?.days_over != null) daysLeft = -Math.abs(this.toNum(r.days_over));

    let expiry: string | Date | null = r?.expiry_date ?? r?.expiry ?? r?.exp ?? null;
    if (daysLeft === undefined && expiry) {
      const d = new Date(expiry);
      if (!isNaN(+d)) {
        const today = new Date(); today.setHours(0,0,0,0);
        d.setHours(0,0,0,0);
        daysLeft = Math.floor((+d - +today) / (1000 * 60 * 60 * 24));
      }
    }
    if (daysLeft === undefined) daysLeft = 0;

    return {
      id: id || `${name}-${batch}`,
      name: r?.name ?? '',
      batch_no: r?.batch_no ?? r?.batch ?? '',
      expiry_date: expiry,
      quantity: qty,
      mrp,
      purchase_price: purchase,
      daysLeft,
      strength: r?.strength ?? r?.dosage_strength ?? r?.power ?? r?.pack ?? undefined,
    };
  }

  expiryTab = signal<ExpiryTab>('expired');
  setExpiryTab(tab: ExpiryTab) { this.expiryTab.set(tab); }

  expiryRows(): ExpiryViewRow[] {
    const list = this.expiryTab() === 'expired' ? this.expired() : this.nearExpiry();
    return (list || []).map(x => this.mapExpiryRow(x));
  }

  private sumTotals(list: any[]) {
    const qty  = list.reduce((s, r) => s + this.toNum(r?.quantity ?? r?.qty ?? r?.stock), 0);
    const mrp  = list.reduce((s, r) => s + this.toNum(r?.quantity ?? r?.qty ?? r?.stock) * this.mrpOf(r), 0);
    const cost = list.reduce((s, r) => s + this.toNum(r?.quantity ?? r?.qty ?? r?.stock) * this.purchaseOf(r), 0);
    return { qty, mrp, cost };
  }

  expiredTotals()  { return this.sumTotals((this.expired() || []).map(x => this.mapExpiryRow(x))); }
  near30Totals()   { return this.sumTotals((this.nearExpiry() || []).map(x => this.mapExpiryRow(x))); }
  currentTotals()  { return this.sumTotals(this.expiryRows()); }
  overallTotals()  { return this.sumTotals([...(this.expired() || []), ...(this.nearExpiry() || [])].map(x => this.mapExpiryRow(x))); }

  trackById = (_: number, r: ExpiryViewRow) => r.id ?? r.batch_no ?? r.name;

  printExpiry() { window.print(); }

  exportExpiryCsv() {
    const rows = this.expiryRows();
    const header = ['Name','Batch','Expiry','DaysLeft','Qty','MRP','Purchase','MRPValue','CostValue'];
    const lines = [header.join(',')];

    const toCsv = (v: any) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    for (const r of rows) {
      const mrpVal  = (r.quantity || 0) * (r.mrp || 0);
      const costVal = (r.quantity || 0) * (r.purchase_price || 0);
      lines.push([
        toCsv(r.name),
        toCsv(r.batch_no ?? ''),
        toCsv(this.fmtDateUTC(r.expiry_date)),
        r.daysLeft,
        r.quantity,
        r.mrp,
        r.purchase_price,
        mrpVal,
        costVal,
      ].join(','));
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expiry-${this.expiryTab()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ---------------- Inventory value / turnover ---------------- */
  private currentInventoryValue(): number {
    return this.medicines().reduce((sum, m) => {
      const unitCost = Number((m as any).purchase_price ?? (m as any).price ?? (m as any).mrp ?? 0);
      const qty = Number((m as any).stock ?? 0);
      return sum + unitCost * qty;
    }, 0);
  }

  private closingInventoryValue(): number { return this.currentInventoryValue(); }
  openingInventoryValue = signal<number | null>(null);

  turnover = computed(() => {
    const cogs = Number(this.saMonth()?.totalPurchaseValue ?? 0);
    const closing = this.closingInventoryValue();
    const opening = this.openingInventoryValue();
    const avgInv = (opening != null && opening >= 0) ? (opening + closing) / 2 : closing;

    const monthlyTurns = avgInv > 0 ? cogs / avgInv : 0;
    const yearlyTurns  = monthlyTurns * 12;
    const daysInInventory =
      yearlyTurns > 0 ? Math.round(365 / yearlyTurns)
      : monthlyTurns > 0 ? Math.round(30 / monthlyTurns)
      : 0;

    return { monthlyTurns, yearlyTurns, daysInInventory, cogs, avgInv, opening, closing };
  });

  /* ---------------- Supplier & Cat×Co summaries ---------------- */
  private supplierOf(m: any): string {
    return this.pickStr(
      m?.supplier_name, m?.supplier, m?.vendor, m?.vendor_name,
      m?.distributor, m?.wholesaler
    );
  }

  private companyOf(m: any): string | undefined {
    return this.firstCleanLabel(
      m?.company, m?.company_name, m?.companyName,
      m?.manufacturer, m?.manufacturer_name, m?.manufacturerName,
      m?.brand, m?.brand_name, m?.brandName,
      m?.mfg, m?.mfg_name, m?.mfgCompany, m?.mfg_company,
      m?.firm, m?.firm_name, m?.maker, m?.make
    );
  }

  private categoryOf(m: any): string | undefined {
    return this.firstCleanLabel(m?.category, m?.category_name, m?.type, m?.section, m?.form);
  }

  private stockOf(m: any): number { return this.toNum(m?.stock ?? m?.qty ?? m?.quantity); }
  private mrpUnitOf(m: any): number { return this.toNum(m?.mrp ?? m?.price ?? m?.sale_price); }
  private costUnitOf(m: any): number { return this.toNum(m?.purchase_price ?? m?.cost ?? m?.buy_price ?? m?.price); }
  private gstPctOf(m: any): number {
    const cgst = this.toNum(m?.cgst ?? m?.cgst_percent);
    const sgst = this.toNum(m?.sgst ?? m?.sgst_percent);
    const tax  = this.toNum(m?.gst ?? m?.tax ?? m?.tax_pct);
    const sum = cgst + sgst;
    return sum > 0 ? sum : tax;
  }
  private genericOf(m: any): string {
    return this.pickStr(m?.generic_name, m?.composition, m?.compound, m?.salt, m?.salt_name, m?.constituents);
  }
  private daysLeft(expiry: any): number {
    const d = new Date(expiry);
    if (isNaN(+d)) return 0;
    const today = new Date(); today.setHours(0,0,0,0);
    d.setHours(0,0,0,0);
    return Math.floor((+d - +today) / (1000 * 60 * 60 * 24));
  }

  private supplierAgg = computed<SupplierRow[]>(() => {
    const map = new Map<string, SupplierRow>();
    for (const m of this.medicines() || []) {
      const supplier = this.supplierOf(m);
      const qty = this.stockOf(m);
      const mrp = this.mrpUnitOf(m);
      const cost = this.costUnitOf(m);

      const key = supplier || '—';
      const prev = map.get(key) || { supplier: key, skus: 0, stock: 0, mrpValue: 0, costValue: 0 };
      prev.skus += 1;
      prev.stock += qty;
      prev.mrpValue += qty * mrp;
      prev.costValue += qty * cost;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.mrpValue - a.mrpValue);
  });

  private catCoAgg = computed<CatCoRow[]>(() => {
    const map = new Map<string, CatCoRow>();
    for (const m of this.medicines() || []) {
      const category = this.categoryOf(m);
      if (!category) continue; // drop "=", blanks, N/A, etc.

      const company = this.companyOf(m) ?? '—';
      const qty  = this.stockOf(m);
      const mrp  = this.mrpUnitOf(m);
      const cost = this.costUnitOf(m);

      const key = `${category}||${company}`;
      const prev = map.get(key) || { category, company, skus: 0, stock: 0, mrpValue: 0, costValue: 0 };
      prev.skus += 1;
      prev.stock += qty;
      prev.mrpValue += qty * mrp;
      prev.costValue += qty * cost;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.mrpValue - a.mrpValue);
  });

  supplierRows(): SupplierRow[] { return this.supplierAgg(); }
  catCoRows(): CatCoRow[] { return this.catCoAgg(); }

  /* ---------------- Supplier drill-down ---------------- */
  openSupplier(supplier: string) { this.selectedSupplier.set(supplier || '—'); }
  closeSupplier() { this.selectedSupplier.set(null); }

  supplierDetailRows(): SupplierDetailRow[] {
    const supplier = this.selectedSupplier();
    if (!supplier) return [];
    const list = (this.medicines() || []).filter(m => this.supplierOf(m) === supplier);

    return list.map(m => {
      const expiry = (m as any).expiry ?? (m as any).expiry_date ?? null;
      return {
        id: (m as any).id ?? (m as any).medicine_id,
        name: this.pickStr((m as any).name, (m as any).medicine_name),
        generic: this.genericOf(m),
        batch: this.pickStr((m as any).batch, (m as any).batch_no),
        expiry,
        daysLeft: expiry ? this.daysLeft(expiry) : 0,
        qty: this.stockOf(m),
        purchase: this.costUnitOf(m),
        gstPct: this.gstPctOf(m),
        mrp: this.mrpUnitOf(m),
        company: this.companyOf(m),
        category: this.categoryOf(m),
      } as SupplierDetailRow;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }

  supplierDetailTotals() {
    const rows = this.supplierDetailRows();
    const qty = rows.reduce((s, r) => s + this.toNum(r.qty), 0);
    const mrpValue = rows.reduce((s, r) => s + this.toNum(r.qty) * this.toNum(r.mrp), 0);
    const costValue = rows.reduce((s, r) => s + this.toNum(r.qty) * this.toNum(r.purchase), 0);
    return { qty, mrpValue, costValue };
  }

  /* ---------------- Report nav ---------------- */
  generateSalesReport() {
    if (!this.saToday()) this.fetchAnalytics('today');
    if (!this.saMonth()) this.fetchAnalytics('month');
    this.activeReport.set('sales');
  }
  generateInventoryReport() {
    if (!this.saMonth()) this.fetchAnalytics('month');
    this.activeReport.set('inventory');
  }
  generateExpiryReport() { this.activeReport.set('expiry'); }

  expiredCount(): number {
    const list = this.medicines(); let n = 0; const now = Date.now();
    for (const m of list as any[]) {
      const exp = (m as any).expiry ?? (m as any).expiry_date; if (!exp) continue;
      const dt = new Date(exp); if (!isNaN(+dt) && +dt < now) n++;
    }
    return n;
  }

  near30Count(): number {
    const list = this.medicines(); let n = 0; const now = Date.now();
    for (const m of list as any[]) {
      const exp = (m as any).expiry ?? (m as any).expiry_date; if (!exp) continue;
      const dt = new Date(exp); if (isNaN(+dt)) continue;
      const days = Math.ceil((+dt - now) / (1000 * 60 * 60 * 24));
      if (days >= 0 && days <= 30) n++;
    }
    return n;
  }

  // add inside SalesReportsComponent class
  trackBySupplierDetail = (_: number, r: SupplierDetailRow) =>
    r.id ?? `${r.name}|${r.batch ?? ''}`;

  // ---- Category × Company drill-down state
  selectedCatCo = signal<{ category: string; company: string } | null>(null);

  openCatCo(row: { category: string; company: string }) {
    const category = row.category || '—';
    const company  = row.company  || '—';
    this.selectedCatCo.set({ category, company });
  }

  closeCatCo() {
    this.selectedCatCo.set(null);
  }

  // Map any medicine to the SupplierDetailRow shape (shared by both drill-downs)
  private mapMedicineToDetail(m: any): SupplierDetailRow {
    const expiry = (m as any).expiry ?? (m as any).expiry_date ?? null;
    return {
      id: (m as any).id ?? (m as any).medicine_id,
      name: this.pickStr((m as any).name, (m as any).medicine_name),
      generic: this.genericOf(m),
      batch: this.pickStr((m as any).batch, (m as any).batch_no),
      expiry,
      daysLeft: expiry ? this.daysLeft(expiry) : 0,
      qty: this.stockOf(m),
      purchase: this.costUnitOf(m),
      gstPct: this.gstPctOf(m),
      mrp: this.mrpUnitOf(m),
      company: this.companyOf(m),
      category: this.categoryOf(m),
      supplier: this.supplierOf(m),
    };
  }

  // Rows for the Category × Company detail table
  catCoDetailRows(): SupplierDetailRow[] {
    const cc = this.selectedCatCo();
    if (!cc) return [];
    const list = (this.medicines() || []).filter(m =>
      this.categoryOf(m) === cc.category &&
      (cc.company === '—' || this.companyOf(m) === cc.company)
    );
    return list.map(m => this.mapMedicineToDetail(m))
               .sort((a, b) => a.name.localeCompare(b.name));
  }

  // add this field anywhere in the class
  categoryFilter = '';

  // unique category list (for the dropdown)
  categories = computed(() => {
    const s = new Set<string>();
    for (const m of this.medicines() || []) {
      const c = this.categoryOf(m);
      if (c) s.add(c);
    }
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  });

  // table rows with optional category filter
  catCoRowsFiltered = computed(() => {
    const cat = (this.categoryFilter || '').trim();
    const rows = this.catCoAgg();
    return cat ? rows.filter(r => r.category === cat) : rows;
  });

  // when user selects a category, open the detail modal for that category
  onCategoryFilter() {
    if (this.categoryFilter) {
      this.selectedCatCo.set({ category: this.categoryFilter, company: '—' });
    } else {
      this.closeCatCo();
    }
  }

  // Totals for the Category × Company detail table
  catCoDetailTotals() {
    const rows = this.catCoDetailRows();
    const qty = rows.reduce((s, r) => s + Number(r.qty || 0), 0);
    const mrpValue = rows.reduce((s, r) => s + Number(r.qty || 0) * Number(r.mrp || 0), 0);
    const costValue = rows.reduce((s, r) => s + Number(r.qty || 0) * Number(r.purchase || 0), 0);
    return { qty, mrpValue, costValue };
  }

  // Return expiry from either SupplierDetailRow (expiry) or ExpiryViewRow (expiry_date/exp)
getExpiry(row: unknown): string | Date | null {
  const r = row as any;
  return r?.expiry ?? r?.expiry_date ?? r?.exp ?? null;
}

// returns the numeric days (negative if expired), or null if unknown
daysValue(row: any): number | null {
  const left = row?.days_left;
  const over = row?.days_over;

  if (left !== undefined && left !== null) return Number(left);
  if (over !== undefined && over !== null) return -Math.abs(Number(over));

  // fallback: compute from any expiry field if present
  const exp = this.getExpiry(row); // you already have getExpiry(...)
  if (exp) {
    const d = new Date(exp);
    if (!isNaN(+d)) {
      const today = new Date(); today.setHours(0,0,0,0);
      d.setHours(0,0,0,0);
      return Math.ceil((+d - +today) / (1000 * 60 * 60 * 24));
    }
  }
  return null;
}

}
