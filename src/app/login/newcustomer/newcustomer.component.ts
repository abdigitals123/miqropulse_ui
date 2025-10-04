import { Component, OnInit, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  ServerService,
  SaleHeaderDto,
  PagedSalesResponse,
  SaleItemDto,
} from '../server.service';

type SaleHeaderRow = SaleHeaderDto & { ui_disc_pct: number };

// ---- Optional: the cart item type used on the New Sale screen
type CartItem = {
  id?: number;
  name?: string;
  price: number;
  qty: number;
  discPct?: number;     // per-line discount percent
  line_total?: number;  // if you already compute it server-side
};

@Component({
  selector: 'app-newcustomer',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './newcustomer.component.html',
  styleUrls: ['./newcustomer.component.css'],
})
export class NewcustomerComponent implements OnInit {
  // ------------ Bill Registry state ------------
  q = signal<string>('');
  page = signal<number>(1);
  pageSize = signal<number>(10);

  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  // store precomputed ui_disc_pct in rows
  rows = signal<SaleHeaderRow[]>([]);
  total = signal<number>(0);

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize()))
  );

  private _debounce?: ReturnType<typeof setTimeout>;

  // auto search debounce
  readonly searchEffect = effect((onCleanup) => {
    void this.q();
    clearTimeout(this._debounce);
    this._debounce = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 350);
    onCleanup(() => clearTimeout(this._debounce));
  });

  constructor(private api: ServerService, private router: Router) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.getSales(this.q(), this.page(), this.pageSize()).subscribe({
      next: (res: PagedSalesResponse) => {
        const decorated: SaleHeaderRow[] = (res.rows ?? []).map((r) => ({
          ...r,
          ui_disc_pct: this.discPct(r), // <- precompute once
        }));
        this.rows.set(decorated);
        this.total.set(res.total ?? 0);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load bills.');
        this.loading.set(false);
      },
    });
  }

  prev(): void {
    if (this.page() > 1) {
      this.page.set(this.page() - 1);
      this.load();
    }
  }

  next(): void {
    if (this.page() < this.totalPages()) {
      this.page.set(this.page() + 1);
      this.load();
    }
  }

  trackById = (_: number, row: SaleHeaderRow) => row.id;

  editPatient(patientId: string) {
    this.router.navigate(['/editcustomer', patientId]);
  }

  viewcustomer(patientId: string) {
    this.router.navigate(['/viewcustomer', patientId]);
  }

  // ====== Expandable details (items) ======
  expandedId = signal<number | null>(null);
  private _itemsCache = new Map<number, SaleItemDto[]>();

  toggleDetails(r: SaleHeaderRow) {
    if (this.expandedId() === r.id) {
      this.expandedId.set(null);
      return;
    }
    this.expandedId.set(r.id);

    if (!this._itemsCache.has(r.id)) {
      const key: number | string = r.id; // could use r.bill_no too
      this.api.getSaleItems(key).subscribe({
        next: (rows: SaleItemDto[]) => this._itemsCache.set(r.id, rows || []),
        error: () => this._itemsCache.set(r.id, []),
      });
    }
  }

  itemsFor(id: number): SaleItemDto[] {
    return this._itemsCache.get(id) || [];
  }

  // ---------- Discount helpers (list/expand view) ----------
  private discPct(r: SaleHeaderDto): number {
    const v =
      (r as any).discount_percent ??
      (r as any).overall_disc_pct ??
      (r as any).disc_pct ??
      0;
    const n = +v;
    return Number.isFinite(n) ? n : 0;
  }

  /** Use discount_amount if present; otherwise derive from subtotal and % (list view) */
  discountAmount(r: SaleHeaderDto): number {
    const direct = (r as any).discount_amount;
    if (direct !== undefined && direct !== null && Number.isFinite(+direct)) {
      return this.round2(+direct);
    }

    const pct = this.discPct(r);
    const sub = Number.isFinite(+((r as any).subtotal)) ? +((r as any).subtotal) : NaN;
    if (Number.isFinite(sub) && Number.isFinite(pct) && pct > 0) {
      return this.round2((sub * pct) / 100);
    }
    return 0;
  }

  /** Per-line discount percent (for item table in details) */
  discPctItem(it: SaleItemDto, parent?: SaleHeaderDto): number | null {
    const v =
      (it as any).discount_percent ??
      (it as any).discPct ??
      (it as any).disc_pct;

    if (v !== undefined && v !== null) {
      const n = +v;
      if (Number.isFinite(n)) return n;
    }

    if (parent) {
      const overall =
        (parent as any).ui_disc_pct ??
        (parent as any).discount_percent ??
        (parent as any).overall_disc_pct ??
        (parent as any).disc_pct ??
        0;
      const n = +overall;
      return Number.isFinite(n) ? n : null;
    }
    return null;
  }

  // ---- Date helper for table ----
  billDate(r: SaleHeaderDto): Date | null {
    const cand: any =
      (r as any).created_at ??
      (r as any).bill_date ??
      (r as any).date ??
      (r as any).createdAt ??
      (r as any).at;

    if (cand == null) return null;
    if (cand instanceof Date && !isNaN(+cand)) return cand;

    const s = String(cand).trim();
    if (/^\d+$/.test(s)) {
      const n = +s;
      const ms = s.length === 10 ? n * 1000 : n;
      const d = new Date(ms);
      return isNaN(+d) ? null : d;
    }
    const iso = s.includes('T') ? s : s.includes(' ') ? s.replace(' ', 'T') : s + 'T00:00:00';
    const d = new Date(iso);
    return isNaN(+d) ? null : d;
  }

  // ========= NEW SALE SCREEN: auto Overall Discount (%) =========

  private round2(n: number): number {
    return Math.round((+n + Number.EPSILON) * 100) / 100;
  }

  /** The live cart for the New Sale form. Make sure you push your line items here. */
  cart = signal<CartItem[]>([]);

  /** Σ price × qty BEFORE any discount */
  cartSubtotalBeforeDiscount = computed(() =>
    this.round2(
      this.cart().reduce((sum, it) => sum + (+it.price || 0) * (+it.qty || 0), 0)
    )
  );

  /**
   * Σ line totals AFTER per-item discount.
   * If a line already has line_total, we trust it; otherwise compute with discPct.
   */
  lineSubtotalAfterItemDiscount = computed(() =>
    this.round2(
      this.cart().reduce((sum, it) => {
        const price = +it.price || 0;
        const qty   = +it.qty   || 0;
        const pct   = +(it.discPct ?? 0);
        const lt    = (it as any).line_total;
        const after = Number.isFinite(+lt) ? +lt : price * qty * (1 - pct / 100);
        return sum + after;
      }, 0)
    )
  );

  /** Total discount amount taken by the line-items */
  itemDiscountAmount = computed(() =>
    this.round2(this.cartSubtotalBeforeDiscount() - this.lineSubtotalAfterItemDiscount())
  );

  /**
   * >>> AUTO Overall Discount (%) <<<
   * Weighted average across all lines: (discountAmount / subtotalBefore) * 100.
   * Read-only (don’t let users type here, or you'll double-discount).
   */
  autoOverallDiscPct = computed(() => {
    const before = this.cartSubtotalBeforeDiscount();
    if (before <= 0) return 0;
    return this.round2((this.itemDiscountAmount() / before) * 100);
  });

  /** Taxable base is the AFTER-discount subtotal (don’t subtract again) */
  taxable = computed(() => this.lineSubtotalAfterItemDiscount());

  // GST (you can override the defaults if needed)
  sgstPct = signal<number>(6);
  cgstPct = signal<number>(6);

  sgstAmount = computed(() =>
    this.round2(this.taxable() * (this.sgstPct() || 0) / 100)
  );
  cgstAmount = computed(() =>
    this.round2(this.taxable() * (this.cgstPct() || 0) / 100)
  );

  grandTotal = computed(() =>
    this.round2(this.taxable() + this.sgstAmount() + this.cgstAmount())
  );

  // -------- UI helpers for template events (prevents TS template errors) --------
  onQtyInput(i: number, ev: Event) {
    const v = (ev.target as HTMLInputElement).valueAsNumber;
    this.setQty(i, v);
  }
  onLineDiscInput(i: number, ev: Event) {
    const v = (ev.target as HTMLInputElement).valueAsNumber;
    this.setLineDisc(i, v);
  }

  /** Small helper to show a clean line total in the table */
  lineTotalDisplay(it: CartItem): number {
    const price = +it.price || 0;
    const qty   = +it.qty   || 0;
    const pct   = +(it.discPct ?? 0);
    const lt    = (it as any).line_total;
    const after = Number.isFinite(+lt) ? +lt : price * qty * (1 - pct / 100);
    return this.round2(after);
  }

  // Convenience setters your inputs call
  setQty(i: number, qty: number) {
    const arr = [...this.cart()];
    if (!arr[i]) return;
    arr[i] = { ...arr[i], qty: Math.max(0, +qty || 0) };
    this.cart.set(arr);
  }
  setLineDisc(i: number, pct: number) {
    const arr = [...this.cart()];
    if (!arr[i]) return;
    arr[i] = { ...arr[i], discPct: Math.max(0, +pct || 0) };
    this.cart.set(arr);
  }
  removeLine(i: number) {
    const arr = [...this.cart()];
    arr.splice(i, 1);
    this.cart.set(arr);
  }
  addLine(it: CartItem) {
    this.cart.set([ ...this.cart(), it ]);
  }
}
