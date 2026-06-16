import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { API_BASE_URL } from '../constants/api';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authStorageKey = 'usuarioLogado';
  private readonly guestStorageKey = 'acessoSemLogin';
  private readonly http = inject(HttpClient);

  login(payload: LoginPayload, rememberAccess: boolean): Observable<UsuarioLogado> {
    return this.http.post<UsuarioLogado>(`${API_BASE_URL}/users/login`, payload).pipe(
      tap((usuario) => this.storeAuthenticatedUser(usuario, rememberAccess))
    );
  }

  loginAsGuest(): void {
    localStorage.removeItem(this.authStorageKey);
    sessionStorage.setItem(this.guestStorageKey, JSON.stringify({
      mode: 'guest',
      nome: 'Acesso sem login'
    }));
  }

  logout(): void {
    localStorage.removeItem(this.authStorageKey);
    sessionStorage.removeItem(this.authStorageKey);
    sessionStorage.removeItem(this.guestStorageKey);
  }

  isAuthenticated(): boolean {
    return this.getStoredUser() !== null || this.isGuestAccessEnabled();
  }

  getStoredUser(): UsuarioLogado | null {
    const rawUser = localStorage.getItem(this.authStorageKey) ?? sessionStorage.getItem(this.authStorageKey);

    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as UsuarioLogado;
    } catch {
      this.logout();
      return null;
    }
  }

  isGuestAccessEnabled(): boolean {
    return sessionStorage.getItem(this.guestStorageKey) !== null;
  }

  private storeAuthenticatedUser(usuario: UsuarioLogado, rememberAccess: boolean): void {
    const storage = rememberAccess ? localStorage : sessionStorage;
    const otherStorage = rememberAccess ? sessionStorage : localStorage;

    otherStorage.removeItem(this.authStorageKey);
    sessionStorage.removeItem(this.guestStorageKey);
    storage.setItem(this.authStorageKey, JSON.stringify(usuario));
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
