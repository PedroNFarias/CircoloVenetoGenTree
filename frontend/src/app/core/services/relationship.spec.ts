import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import { RelationshipService } from './relationship';

describe('RelationshipService', () => {
  let service: RelationshipService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()]
    });
    service = TestBed.inject(RelationshipService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
