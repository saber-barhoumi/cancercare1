import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiResponse<T> {
  [key: string]: T | unknown;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  get<T>(path: string, params?: any): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${path}`, { params, withCredentials: true });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}${path}`, body, { withCredentials: true });
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(`${this.baseUrl}${path}`, body, { withCredentials: true });
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}${path}`, { withCredentials: true });
  }

  getBlob(path: string, params?: any): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${path}`, { 
      params, 
      responseType: 'blob', 
      withCredentials: true 
    });
  }
  uploadImage(base64: string): Observable<any> {
    // We send a JSON object with the base64 string
    return this.http.post('http://localhost:5000/process-image', { image: base64 });
  }

  analyzeImage(base64: string): Observable<any> {
    return this.http.post('http://localhost:5000/analyze-image', { image: base64 });
  }
}
