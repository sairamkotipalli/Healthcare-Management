import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard, PatientGuard, DoctorGuard, ReceptionistGuard, AdminGuard } from './core/guards/auth.guard';

import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { LandingPageComponent } from './features/landing/landing.component';
import { ProfileComponent } from './features/profile/profile.component';
import { PrescriptionPrintComponent } from './features/prescription-print/prescription-print.component';

const routes: Routes = [
  { path: '', component: LandingPageComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'patient',
    canActivate: [AuthGuard, PatientGuard],
    loadChildren: () => import('./features/patient/patient.module').then(m => m.PatientModule)
  },
  {
    path: 'doctor',
    canActivate: [AuthGuard, DoctorGuard],
    loadChildren: () => import('./features/doctor/doctor.module').then(m => m.DoctorModule)
  },
  {
    path: 'receptionist',
    canActivate: [AuthGuard, ReceptionistGuard],
    loadChildren: () => import('./features/receptionist/receptionist.module').then(m => m.ReceptionistModule)
  },
  {
    path: 'admin',
    canActivate: [AuthGuard, AdminGuard],
    loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule)
  },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'print/prescription/:id', component: PrescriptionPrintComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
