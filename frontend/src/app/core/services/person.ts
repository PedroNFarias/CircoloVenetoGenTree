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

  getAllPeople(): Observable<PersonRecord[]> {
    return this.http.get<PersonRecord[]>(`${API_BASE_URL}/people/getAllPeople`);
  }

  getPersonRelations(personId: number | string): Observable<PersonRelationRecord[]> {
    return this.http.get<PersonRelationRecord[]>(`${API_BASE_URL}/people/getPersonRelations/${personId}`);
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
  id: number | string;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
  observacoes: string | null;
}

export interface PersonRelationRecord {
  id: string;
  relationType: 'SPOUSE' | 'PARENT' | 'CHILD' | 'SIBLING';
  relatedPersonId: number;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
}
