import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { DoctorDashboardComponent } from './dashboard/doctor-dashboard.component';
import { DoctorAppointmentsComponent } from './appointments/doctor-appointments.component';
import { DoctorAddRecordComponent } from './add-medical-record/doctor-add-record.component';
import { DoctorPatientHistoryComponent } from './patient-history/doctor-patient-history.component';

const routes: Routes = [
  { path: 'dashboard', component: DoctorDashboardComponent },
  { path: 'appointments', component: DoctorAppointmentsComponent },
  { path: 'add-medical-record/:id', component: DoctorAddRecordComponent },
  { path: 'patient-history/:id', component: DoctorPatientHistoryComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    DoctorDashboardComponent,
    DoctorAppointmentsComponent,
    DoctorAddRecordComponent,
    DoctorPatientHistoryComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule.forChild(routes)]
})
export class DoctorModule {}
