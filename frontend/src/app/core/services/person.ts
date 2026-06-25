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

  getPersonById(personId: number | string): Observable<PersonRecord> {
    return this.http.get<PersonRecord>(`${API_BASE_URL}/people/getPersonById/${personId}`);
  }

  updatePerson(personId: number | string, payload: UpdatePersonPayload): Observable<PersonRecord> {
    return this.http.put<PersonRecord>(`${API_BASE_URL}/people/updatePerson/${personId}`, payload);
  }

  searchPeople(query: string, limit = 100): Observable<PersonSearchMatch[]> {
    return this.http.get<PersonSearchMatch[]>(`${API_BASE_URL}/people/searchPeople`, {
      params: {
        q: query,
        limit
      }
    });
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

export interface UpdatePersonPayload {
  nome?: string | null;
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

export interface PersonSearchMatch extends PersonRecord {
  score: number;
  trigramScore: number;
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
