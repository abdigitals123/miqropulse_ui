// src/app/login/server.service.ts
import { Injectable } from '@angular/core';
// 1) add this import at the top
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IPatientDto } from './i-patient-dto';
import { catchError, of } from 'rxjs';

// src/app/login/models/inventory-row.ts
export interface InventoryRow {
  id: number;
  name: string;
  generic_name?: string | null;
  batch?: string | null;
  stock: number | null;
  reorder_level?: number | null;
  price?: number | null;
  mrp?: number | null;
  purchase_price?: number | null;
  sale_price?: number | null;
  expiry?: string | null;   // YYYY-MM-DD
  days_left?: number | null;
  days_over?: number | null;
}

export interface LabReportDto {
  id?: number;
  patientId: string;
  lab_no?: string | null;
  test_code?: string | null;
  test_name?: string | null;
  result?: string | number | null;
  units?: string | null;
  reference_range?: string | null;
  status?: 'pending' | 'completed' | 'cancelled' | string;
  reported_at?: string | null;        // ISO datetime
}
export interface MedicineDto {
  id: number;
  name: string;
  batch: string;
  stock: number;
  price: number;
  mrp: number;
  expiry: string;
  barcode?: string | null;
  generic_name?: string | null;
  supplier_id?: number | null;
  supplier_name?: string | null;
  purchase_price?: number | null;
  sale_price?: number | null;
  gst_percent?: number | null;
  sgst_percent?: number | null;
  cgst_percent?: number | null;
  location?: string | null;
  notes?: string | null;
  composition?: string | null;
  compound?: string | null;
  category?: string | null;
}

// src/app/services/server.service.ts
export interface UnifiedPatient {
  global_id: string;
  patient: any;
  legacy_ids: { legacy_id: string; source: 'lab'|'pharmacy'|'other' }[];
  lab_reports: { id:number; test_name:string; ordered_at:string; reported_at:string; status:string }[];
  sales: { id:number; bill_no:string; created_at:string; total_amount:number }[];
  sale_lines: { sale_id:number; medicine_name:string; quantity:number; price:number; discount_percent:number }[];
}

export interface CheckoutItem {
  medicine_id: number;
  name: string;
  price: number;
  quantity: number;
  discount_percent?: number;
}

export interface CheckoutRequest {
  customer_name?: string;
  customer_phone?: string;
  payment_mode: 'cash' | 'upi' | 'card' | 'insurance';
  discount_percent?: number;
  sgst_percent?: number;
  cgst_percent?: number;
  items: CheckoutItem[];
}

export interface CheckoutResponse {
  bill_no: string;
  subtotal: number;
  discount_amount: number;
  sgst_amount?: number;
  cgst_amount?: number;
  total: number;
}

export interface PatientDto {
  id: number;
  patientId: string;
  patientName: string;
  gender?: string | null;
  age?: number | null;
  contactNumber?: string | null;
  email?: string | null;
  address?: string | null;
  dob?: string | null;            // YYYY-MM-DD
  allergies?: string | null;
  last_visit?: string | null;     // YYYY-MM-DD
}

export interface SupplierDto {
  id: number;
  name: string;
  contact?: string | null;
  gst?: string | null;
  address?: string | null;
  last_order?: string | null;     // YYYY-MM-DD
}

export interface PurchaseOrderDto {
  id: number;
  po_code: string;
  supplier_id: number;
  supplier: string;
  date: string;                   // YYYY-MM-DD
  amount: number;
  status: 'Delivered' | 'Pending';
}

export interface SalesSummary {
  today: number;
  month: number;
}

export interface LabReportSummary {
  id: number;
  report_no?: string;
  created_at?: string;     // ISO datetime
  status?: string;
  amount?: number;
  due?: number;
}

export interface PrescriptionItem {
  medicine_id: number;
  name: string;
  quantity: number;
  price: number;
}

export interface PrescriptionSummary {
  id: number;
  bill_no: string;
  date: string;     // ISO datetime
  total: number;
  items?: PrescriptionItem[];
}

export type ActivityType = 'sale' | 'low_stock' | 'patient';
export interface ActivityItem {
  type: ActivityType;
  title: string;
  at: string; // ISO datetime
}

export interface SaleItemRow {
  sale_id: number;
  bill_no: string;
  created_at: string;  // ISO
  medicine_id: number;
  name: string;
  quantity: number;
  price: number;
  line_total: number;
}
export type Gender = 'male' | 'female' | 'other' | 'na';
export type PayMode = 'cash' | 'upi' | 'card' | 'insurance';

export interface SaleHeaderDto {
  id: number;
  bill_no: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_gender: 'male' | 'female' | 'other' | 'na' | null;
  payment_mode: 'cash' | 'upi' | 'card' | 'insurance' | null;
  discount_percent: number;
  subtotal: number;
  discount_amount: number;
  gst_amount: number;
  total: number;
  created_at: string | Date | null;
  patientId: string;               // char(12)
  patient_global_id: string | null; // varchar(16)
}
export interface SaleItemDto {
  id: number;
  sale_id: number;
  medicine_id: number;
  name: string;
  price: number;
  quantity: number;
  line_total: number;
  patientId: string;
}
export interface PagedSalesResponse {
  page: number;
  pageSize: number;
  total: number;
  rows: SaleHeaderDto[];
}

export interface PurchaseItem {
  medicine_id: number;
  medicine_name: string;
  qty: number;
  unit_price: number;
  line_discount_pct?: number | null;
  line_total: number;
}

export interface SaleHeaderDto {
  id: number;
  bill_no: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_gender: 'male' | 'female' | 'other' | 'na' | null;
  payment_mode: 'cash' | 'upi' | 'card' | 'insurance' | null;
  discount_percent: number;
  subtotal: number;
  discount_amount: number;
  gst_amount: number;
  total: number;
  created_at: string | Date | null;
  patientId: string;               // char(12)
  patient_global_id: string | null; // varchar(16)
}

export interface SaleItemDto {
  id: number;
  sale_id: number;
  medicine_id: number;
  name: string;
  price: number;
  quantity: number;
  line_total: number;
  patientId: string;
}

/* =========================
 * Service
 * ========================= */
@Injectable({ providedIn: 'root' })
export class ServerService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  /* -------- PHARMACY: MEDICINES -------- */

    private medicinesCache$?: Observable<MedicineDto[]>;

  getMedicines(q = ''): Observable<MedicineDto[]> {
    const url = q
      ? `${this.apiUrl}/medicines?q=${encodeURIComponent(q)}`
      : `${this.apiUrl}/medicines`;
    return this.http.get<MedicineDto[]>(url);
  }

  getMedicineById(id: number): Observable<MedicineDto> {
    return this.http.get<MedicineDto>(`${this.apiUrl}/medicines/${id}`);
  }

  addMedicine(payload: Partial<MedicineDto>): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/medicines`, payload);
  }

  updateMedicine(id: number, dto: Partial<MedicineDto>): Observable<MedicineDto> {
    return this.http.put<MedicineDto>(`${this.apiUrl}/medicines/${id}`, dto);
  }

  deleteMedicine(id: number) {
    return this.http.delete(`${this.apiUrl}/medicines/${id}`);
  }

  /* -------- PHARMACY: SUPPLIERS (RESTORED) -------- */
  getSuppliers(): Observable<SupplierDto[]> {
    return this.http.get<SupplierDto[]>(`${this.apiUrl}/suppliers`);
  }

  addSupplier(payload: Partial<SupplierDto>): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/suppliers`, payload);
  }

  updateSupplier(id: number, payload: Partial<SupplierDto>) {
    return this.http.put(`${this.apiUrl}/suppliers/${id}`, payload);
  }

  deleteSupplier(id: number) {
    return this.http.delete(`${this.apiUrl}/suppliers/${id}`);
  }

  /* -------- PHARMACY: PURCHASE ORDERS (RESTORED) -------- */
  getPurchaseOrders(): Observable<PurchaseOrderDto[]> {
    return this.http.get<PurchaseOrderDto[]>(`${this.apiUrl}/purchase-orders`);
  }

  createPurchaseOrder(payload: { supplier_id: number; date: string; amount: number; status?: string }) {
    return this.http.post<{ id: number; po_code: string }>(`${this.apiUrl}/purchase-orders`, payload);
  }

  /* -------- PHARMACY: PATIENTS -------- */
  getPatients(q = ''): Observable<PatientDto[]> {
    const url = q
      ? `${this.apiUrl}/patients?q=${encodeURIComponent(q)}`
      : `${this.apiUrl}/patients`;
    return this.http.get<PatientDto[]>(url);
  }

  addPatient(payload: Partial<PatientDto>): Observable<{ id: number; patientId: string }> {
    return this.http.post<{ id: number; patientId: string }>(`${this.apiUrl}/patients`, payload);
  }

  /** Update by human-friendly patientId (string) */
  updatecustomer(patientId: string, payload: Partial<IPatientDto>) {
    return this.http.put(`${this.apiUrl}/patients/${encodeURIComponent(patientId)}`, payload);
  }

  /** Read by human-friendly patientId (string) */
  getPatientById(patientId: string) {
    return this.http.get<IPatientDto>(`${this.apiUrl}/patients/${encodeURIComponent(patientId)}`);
  }

  /* -------- PHARMACY: SALES / CHECKOUT -------- */
  checkoutSale(payload: {
    customer_name?: string;
    customer_phone?: string;
    customer_gender?: 'male' | 'female' | 'other' | 'na';
    patientId?: string;
    payment_mode: 'cash' | 'upi' | 'card' | 'insurance';
    discount_percent?: number;
    sgst_percent?: number;
    cgst_percent?: number;
    items: Array<{ medicine_id: number; name: string; price: number; quantity: number; discount_percent?: number }>;
  }) {
    const body = { ...payload, patientId: (payload.patientId ?? 'WALKIN000000') };
    return this.http.post<{
      bill_no: string;
      sale_id: number;
      subtotal: number;
      discount_amount: number;
      gst_amount: number;
      total: number;
    }>(`${this.apiUrl}/sales/checkout`, body);
  }



  getRecentActivity(limit = 10): Observable<ActivityItem[]> {
    return this.http.get<ActivityItem[]>(`${this.apiUrl}/reports/recent-activity?limit=${limit}`);
  }

  /* -------- LAB API (existing) -------- */
  addReport(reportData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/reports`, reportData);
  }

  generatePatientId(): Observable<{ patientId: string }> {
    return this.http.get<{ patientId: string }>(`${this.apiUrl}/generate-patient-id`);
  }

  getTestAmount(testName: string): Observable<{ amount: number }> {
    return this.http.get<{ amount: number }>(`${this.apiUrl}/tests/amount?name=${encodeURIComponent(testName)}`);
  }

  registerUser(user: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, user);
  }

  loginUser(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials);
  }

  forgotPassword(email: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email, password: newPassword });
  }

  getAllReports(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reports`);
  }

  getReportById(id: string) {
    return this.http.get(`${this.apiUrl}/reports/${id}`);
  }

  getReportByPatientId(patientId: string) {
    return this.http.get(`${this.apiUrl}/reports/patient/${patientId}`);
  }

  updateReportResults(report: any) {
    return this.http.put(`${this.apiUrl}/reports/${report.id}/results`, report);
  }

  getTestsForReport(reportId: string) {
    return this.http.get<any[]>(`${this.apiUrl}/reports/${reportId}/tests`);
  }

  getReportTests(reportId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reports/${reportId}/tests`);
  }

  updateReportTests(reportId: number, tests: any[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/reports/${reportId}/tests`, { tests });
  }

  getMultipleTestDetails(testNames: string[]): Observable<any[]> {
    return this.http.post<any[]>(`${this.apiUrl}/tests/details`, { testNames });
  }

  getUnitsAndRange(testName: string, gender: string) {
    const encoded = encodeURIComponent(testName);
    return this.http.get(`${this.apiUrl}/tests/${encoded}/${gender}`);
  }

  getTechnicianPerformance() {
    return this.http.get<{ technician_name: string; report_count: number }[]>(
      `${this.apiUrl}/statistics/technician-performance`
    );
  }

  updateTestResults(reportId: string, payload: any) {
    return this.http.put(`${this.apiUrl}/reports/${reportId}/tests`, payload);
  }

  getDueReports() {
    return this.http.get<any[]>(`${this.apiUrl}/reports/due`);
  }

  clearDue(patientId: string) {
    return this.http.post(`${this.apiUrl}/clear-due`, { patientId });
  }

  getDoughnutData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/chart/doughnut`);
  }

  getLineData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/chart/line`);
  }

  getBarData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/chart/bar`);
  }

  generateBillPDF(patientId: string) {
    return this.http.post(`${this.apiUrl}/reports/${patientId}/generate-pdf`, {});
  }

  generateInvoice(patientId: string) {
    return this.http.post(`${this.apiUrl}/reports/${patientId}/generate-pdf`, {});
  }

  generatePDF(patientId: string) {
    return this.http.post<{ file: string }>(`${this.apiUrl}/reports/${patientId}/generate-pdf`, {});
  }

  // Check if patient exists by ID or contact number
  getPatientByIdOrMobile(id: string) {
    return this.http.get<any>(`${this.apiUrl}/check-patient/${id}`);
  }

  /* -------- Patient View helpers -------- */
  getPatientPrescriptions(patientId: string) {
    // Change the URL to your real endpoint if needed:
    return this.http.get<PrescriptionSummary[]>(
      `${this.apiUrl}/prescriptions/patient/${encodeURIComponent(patientId)}`
    );
  }

  getPatientLabReports(patientId: string) {
    return this.http.get<LabReportSummary[]>(
      `${this.apiUrl}/reports/patient/${encodeURIComponent(patientId)}`
    );
  }

  // Search across global + legacy ids
searchPatientsUnified(q: string) {
  const url = `${this.apiUrl}/unified/search`;
  if (q && q.trim().length) {
    const params = new HttpParams().set('q', q.trim());
    return this.http.get<any[]>(url, { params });
  }
  return this.http.get<any[]>(url);
}
// 3) point unified endpoints to this.apiUrl as well
getUnifiedPatient(idOrLegacy: string) {
  return this.http.get<any>(
    `${this.apiUrl}/patients/lookup/${encodeURIComponent(idOrLegacy)}`
  );
}

linkIds(oldId: string, oldIdSource: 'lab' | 'pharmacy' | 'other', newGlobalId: string) {
  return this.http.post<{ ok: boolean; global_id: string }>(
    `${this.apiUrl}/unified/link-ids`,
    { oldId, oldIdSource, newId: newGlobalId }
  );
}
getSaleItemsByPatient(idOrGlobal: string) {
  return this.http.get<SaleItemRow[]>(
    `${this.apiUrl}/sales/items-by-patient/${encodeURIComponent(idOrGlobal)}`
  );
}


  /** GET /api/sales list with optional search & paging */
  getSales(q = '', page = 1, pageSize = 10): Observable<PagedSalesResponse> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('pageSize', String(pageSize));
    if (q.trim()) params = params.set('q', q.trim());

    return this.http.get<PagedSalesResponse>(`${this.apiUrl}/sales`, { params });
  }

  
getPatient(patientId: string) {
  return this.http.get<PatientDto>(`/api/patients/${patientId}`).pipe(
    catchError(err => {
      if (err.status === 404) return of(null);
      throw err;
    })
  );
}


getPatientReports(patientId: string) {
  return this.http.get<LabReportDto[]>(`/api/reports/patient/${patientId}`).pipe(
    catchError(err => err.status === 404 ? of([]) : of([])) // empty list
  );
}

getSaleById(idOrBill: number | string): Observable<SaleHeaderDto> {
  return this.http.get<SaleHeaderDto>(`${this.apiUrl}/sales/${idOrBill}`);
}

getSaleItems(idOrBill: number | string): Observable<SaleItemDto[]> {
  return this.http.get<SaleItemDto[]>(`${this.apiUrl}/sales/${idOrBill}/items`);
}
// server.service.ts
  /* -------- DASHBOARD / REPORTS -------- */
getSalesSummary() {
  return this.http.get<{ today:number; month:number }>(`/api/reports/sales-summary`);
}
getSalesAnalytics(period:'today'|'month') {
  return this.http.get(`/api/reports/sales-analytics`, { params: { period } });
}

  /* -------- INVENTORY REPORTS -------- */
  getLowStock(threshold?: number) {
    const params = threshold && threshold > 0 ? new HttpParams().set('threshold', String(threshold)) : undefined;
    return this.http.get<InventoryRow[]>(`${this.apiUrl}/reports/inventory/low-stock`, { params });
  }

  getNearExpiry(months = 3) {
    const params = new HttpParams().set('months', String(Math.max(1, months)));
    return this.http.get<InventoryRow[]>(`${this.apiUrl}/reports/inventory/near-expiry`, { params });
  }

  getExpired() {
    return this.http.get<InventoryRow[]>(`${this.apiUrl}/reports/inventory/expired`);
  }

  
}
