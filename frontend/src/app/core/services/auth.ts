import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../constants/api';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  login(payload: LoginPayload): Observable<UsuarioLogado> {
    return this.http.post<UsuarioLogado>(`${API_BASE_URL}/users/login`, payload);
  }
}

export interface LoginPayload {
  email: string;
  senha: string;
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  cargo: string;
}
