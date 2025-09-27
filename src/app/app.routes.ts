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


];
