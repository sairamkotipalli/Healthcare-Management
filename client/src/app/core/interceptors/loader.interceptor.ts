import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor } from '@angular/common/http';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { LoaderService } from '../services/loader.service';

@Injectable()
export class LoaderInterceptor implements HttpInterceptor {
  constructor(private loader: LoaderService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Background notification refreshes must not flash the full-page loader
    if (request.method === 'GET' && request.url.endsWith('/notifications')) {
      return next.handle(request);
    }

    this.loader.show();
    return next.handle(request).pipe(
      finalize(() => this.loader.hide())
    );
  }
}
