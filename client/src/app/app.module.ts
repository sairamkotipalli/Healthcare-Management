import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Interceptors
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { LoaderInterceptor } from './core/interceptors/loader.interceptor';
import { ErrorInterceptor } from './core/interceptors/error.interceptor';

// Shared Components
import { LoaderComponent } from './shared/components/loader/loader.component';
import { AlertToastComponent } from './shared/components/alert-toast/alert-toast.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

// Auth
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';

// Landing
import { LandingPageComponent } from './features/landing/landing.component';

// Chatbot
import { ChatbotComponent } from './chatbot/chatbot.component';
import { ProfileComponent } from './features/profile/profile.component';
import { PrescriptionPrintComponent } from './features/prescription-print/prescription-print.component';

@NgModule({
  declarations: [
    AppComponent,
    LandingPageComponent,
    LoaderComponent,
    AlertToastComponent,
    NavbarComponent,
    LoginComponent,
    RegisterComponent,
    ChatbotComponent,
    ProfileComponent,
    PrescriptionPrintComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoaderInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
