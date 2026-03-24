import { TestBed } from '@angular/core/testing';

import { Relationship } from './relationship';

describe('Relationship', () => {
  let service: Relationship;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Relationship);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
