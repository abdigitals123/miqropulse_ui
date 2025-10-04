import { Routes } from '@angular/router';
import { AddReportComponent } from './login/add-report/add-report.component';
import { CreateloginComponent } from './login/createlogin/createlogin.component';
import { DashboardComponent } from './login/dashboard/dashboard.component';
import { Component } from '@angular/core';
import { EnterResultsComponent } from './login/enter-results/enter-results.component';
import { ViewReportsComponent } from './login/view-reports/view-reports.component';
import { ViewtestreportComponent } from './login/viewtestreport/viewtestreport.component';
import { ViewBillComponent } from './login/view-bill/view-bill.component';
import { LabStatisticsComponent } from './login/lab-statistics/lab-statistics.component';
import { DueAmountsComponent } from './login/due-amounts/due-amounts.component';
import { SampletrackingComponent } from './login/sampletracking/sampletracking.component';
import { PharmacycomponentComponent } from './login/pharmacycomponent/pharmacycomponent.component';
import { BillComponentComponent } from './login/bill.component/bill.component.component';
import { MedicineEditComponentComponent } from './login/medicine-edit.component/medicine-edit.component.component';
import { SalecomponentComponent } from './login/salecomponent/salecomponent.component';
import { AddmedicineComponent } from './login/addmedicine/addmedicine.component';
import { NewcustomerComponent } from './login/newcustomer/newcustomer.component';
import { PatientEditComponentComponent } from './login/patient-edit.component/patient-edit.component.component';
import { PatientViewComponentComponent } from './login/patient-view-component/patient-view-component.component';
import { PersonalDetailsComponentComponent } from './login/personal-details.component/personal-details.component.component';
import { PurchaseMedicineComponentComponent } from './login/purchase-medicine.component/purchase-medicine.component.component';
import { LabReportComponentComponent } from './login/lab-report.component/lab-report.component.component';
import { SalesReportsComponent } from './login/sales-reports/sales-reports.component';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' }, // Optional default route
  {path: 'login',component: CreateloginComponent },
  { path: 'add-report', component: AddReportComponent },
  {path: 'dashboard', component:DashboardComponent},
  {path: 'add-report',component:AddReportComponent},
  {path: 'enter-results/:id',component:EnterResultsComponent},
  {path: 'view-reports',component:ViewReportsComponent},
  {path: 'view-testreports/:id',component:ViewtestreportComponent},
  {path: 'view-bill/:patientId',component:ViewBillComponent},
  {path: 'enter-results/:id',component:EnterResultsComponent},
  {path: 'statistics',component:LabStatisticsComponent},
  {path: 'dueamount',component:DueAmountsComponent},
  {path: 'sampletracker',component:SampletrackingComponent},
  {path: 'pharmacy',component:PharmacycomponentComponent},
  {path: 'bill',component:BillComponentComponent},
  { path: 'edit/:id', component: MedicineEditComponentComponent },
  {path: 'sales',component:SalecomponentComponent},
  {path: 'addmedicine',component:AddmedicineComponent},
{ path: 'newcustomer', component: NewcustomerComponent },
{ path: 'editcustomer/:id', component: PatientEditComponentComponent },
{ path: 'viewcustomer/:id', component: PatientViewComponentComponent },
{path: 'personal/:id',component:PersonalDetailsComponentComponent},
{path:'purchase/:id',component:PurchaseMedicineComponentComponent},
{path:'lab-report/:id',component:LabReportComponentComponent},
{path: 'salereports',component:SalesReportsComponent},


];
  