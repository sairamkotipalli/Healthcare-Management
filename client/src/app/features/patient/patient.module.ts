import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { PatientDashboardComponent } from './dashboard/patient-dashboard.component';
import { PatientAppointmentsComponent } from './appointments/patient-appointment.componet';
import { MedicalRecordsComponent } from './medical-records/medical-records.component';

const routes: Routes = [
  { path: 'dashboard', component: PatientDashboardComponent },
  { path: 'appointments', component: PatientAppointmentsComponent },
  { path: 'medical-records', component: MedicalRecordsComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    PatientDashboardComponent,
    PatientAppointmentsComponent,
    MedicalRecordsComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule.forChild(routes)]
})
export class PatientModule {}
