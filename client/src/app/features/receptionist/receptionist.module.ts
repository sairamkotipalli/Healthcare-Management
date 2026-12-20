import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { ReceptionistDashboardComponent } from './dashboard/receptionist-dashboard.component';
import { ReceptionistAppointmentsComponent } from './appointments/receptionist-appointemnts';
import { ReceptionistPatientHistoryComponent } from './patient-history/receptionist-patient-history.component';

const routes: Routes = [
  { path: 'dashboard', component: ReceptionistDashboardComponent },
  { path: 'appointments', component: ReceptionistAppointmentsComponent },
  { path: 'patient-history/:id', component: ReceptionistPatientHistoryComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    ReceptionistDashboardComponent,
    ReceptionistAppointmentsComponent,
    ReceptionistPatientHistoryComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule.forChild(routes)]
})
export class ReceptionistModule {}
