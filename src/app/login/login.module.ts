import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AddReportComponent } from './add-report/add-report.component';
import { CreateloginComponent } from './createlogin/createlogin.component';
import { BrowserModule } from '@angular/platform-browser';
import { LabStatisticsComponent } from './lab-statistics/lab-statistics.component';


@NgModule({
  declarations: [
    AddReportComponent,
    CreateloginComponent
   ],
  imports: [
    BrowserModule,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    LabStatisticsComponent,
    
    
  
  
    
  ]
})
export class LoginModule { }
