import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../constants/api';

@Injectable({
  providedIn: 'root'
})
export class RelationshipService {
  private readonly http = inject(HttpClient);

  createRelationship(payload: CreateRelationshipPayload): Observable<RelationshipRecord> {
    return this.http.post<RelationshipRecord>(`${API_BASE_URL}/relationships/createRelationship`, payload);
  }

  getAllRelationships(): Observable<RelationshipRecord[]> {
    return this.http.get<RelationshipRecord[]>(`${API_BASE_URL}/relationships/getAllRelationships`);
  }

  deleteRelationship(relationshipId: string): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/relationships/deleteRelationship/${relationshipId}`);
  }
}

export interface CreateRelationshipPayload {
  personId: number;
  relatedPersonId: number;
  relationType: 'SPOUSE' | 'PARENT' | 'CHILD' | 'SIBLING';
}

export interface RelationshipRecord {
  id: string;
  personId: number;
  relatedPersonId: number;
  relationType: 'SPOUSE' | 'PARENT' | 'CHILD' | 'SIBLING';
}
