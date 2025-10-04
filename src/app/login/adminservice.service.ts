import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AdminSummary {
  kpis: {
    today_sales: number;
    month_sales: number;
    total_patients: number;
    pending_dues: number;
    low_stock: number;
    expiring_30: number;
    lab_reports_today: number;
    samples_in_transit: number;
  };
  tables: {
    recent_sales: any[];
    low_stock_items: any[];
    recent_reports: any[];
  };
}

@Injectable({ providedIn: 'root' })
export class AdminserviceService {
  private base = '/api';
  constructor(private http: HttpClient) {}

  summary(): Observable<AdminSummary> {
    return this.http.get<AdminSummary>(`${this.base}/admin/summary`);
  }

  users(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/users`);
  }

  updateUser(id: number, body: Partial<{ role: string; is_active: number }>): Observable<any> {
    return this.http.patch(`${this.base}/admin/users/${id}`, body);
  }
}
