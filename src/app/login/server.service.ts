import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ServerService {

 private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) { }

  // Add a new report
  addReport(reportData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/reports`, reportData);
  }

  // Auto-generate a patient ID
  generatePatientId(): Observable<{ patientId: string }> {
    return this.http.get<{ patientId: string }>(`${this.apiUrl}/generate-patient-id`);
  }

  // ✅ Get Test Amount from backend
  getTestAmount(testName: string): Observable<{ amount: number }> {
    return this.http.get<{ amount: number }>(`${this.apiUrl}/tests/amount?name=${encodeURIComponent(testName)}`);
  }

  // User APIs
  registerUser(user: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, user);
  }

  loginUser(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials);
  }

  forgotPassword(email: string, newPassword: string): Observable<any> {
    const payload = { email, password: newPassword };
    return this.http.post(`${this.apiUrl}/forgot-password`, payload);
  }

// view reports

getAllReports(): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/reports`);
}


getReportById(id: string) {
  return this.http.get(`${this.apiUrl}/reports/${id}`);
}
// Get Report by Patient ID
getReportByPatientId(patientId: string) {
  return this.http.get(`${this.apiUrl}/reports/patient/${patientId}`);
}
updateReportResults(report: any) {
  return this.http.put(`${this.apiUrl}/reports/${report.id}/results`, report);
}
 /*
  // 🆕 Get all tests for a specific report
  getReportTests(reportId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reports/${reportId}/tests`);
  }

  // 🆕 Update results for report tests
 updateReportTests(reportId: number, tests: any[]): Observable<any> {
  return this.http.put(`${this.apiUrl}/reports/${reportId}/tests`, { tests });
}
  */
 getTestsForReport(reportId: string) {
  return this.http.get<any[]>(`http://localhost:3000/api/reports/${reportId}/tests`);
}


// ✅ GET test results for a report
getReportTests(reportId: number): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/reports/${reportId}/tests`);
}

// ✅ PUT update test results
updateReportTests(reportId: number, tests: any[]): Observable<any> {
  return this.http.put(`${this.apiUrl}/reports/${reportId}/tests`, { tests });
}


// ✅ Get details for multiple test names (fallback)
getMultipleTestDetails(testNames: string[]): Observable<any[]> {
  return this.http.post<any[]>(`${this.apiUrl}/tests/details`, { testNames });
}

/*
getUnitsAndRange(testName: string, gender: string) {
  return this.http.get(`${this.apiUrl}/tests/${encodeURIComponent(testName)}/${gender}`);

}*/
getUnitsAndRange(testName: string, gender: string) {
  const encodedTestName = encodeURIComponent(testName);
  return this.http.get(`${this.apiUrl}/tests/${encodedTestName}/${gender}`);
}


getTechnicianPerformance() {
  return this.http.get<{ technician_name: string, report_count: number }[]>(
    'http://localhost:3000/api/statistics/technician-performance'
  );
}

updateTestResults(reportId: string, payload: any) {
  return this.http.put(`${this.apiUrl}/reports/${reportId}/tests`, payload); // ✅ Correct full URL
}

getDueReports() {
  return this.http.get<any[]>(`${this.apiUrl}/reports/due`);
}

clearDue(patientId: string) {
  return this.http.post('http://localhost:3000/api/clear-due', { patientId });
}

 getDoughnutData(): Observable<any> {
    return this.http.get('http://localhost:3000/api/chart/doughnut');
  }

  getLineData(): Observable<any> {
    return this.http.get('http://localhost:3000/api/chart/line');
  }

  getBarData(): Observable<any> {
    return this.http.get('http://localhost:3000/api/chart/bar');
  }

generateBillPDF(patientId: string) {
  return this.http.post(`${this.apiUrl}/reports/${patientId}/generate-pdf`, {});
}

generateInvoice(patientId: string) {
  return this.http.post(`/api/reports/${patientId}/generate-pdf`, {});
}
generatePDF(patientId: string) {
  return this.http.post<{ file: string }>(
    `http://localhost:3000/api/reports/${patientId}/generate-pdf`,  // ✅ Added /api
    {}
  );
}


}
