import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../constants/api';

@Injectable({
  providedIn: 'root',
})
export class PersonService {
  private readonly http = inject(HttpClient);

  createPerson(payload: CreatePersonPayload): Observable<PersonRecord> {
    return this.http.post<PersonRecord>(`${API_BASE_URL}/people/createPerson`, payload);
  }
}

export interface CreatePersonPayload {
  nome: string;
  sobrenome?: string | null;
  sexo?: string | null;
  data_nascimento?: string | null;
  data_obito?: string | null;
  observacoes?: string | null;
}

export interface PersonRecord {
  id: string;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
  observacoes: string | null;
}
