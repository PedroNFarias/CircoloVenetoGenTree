import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import { PersonService } from './person';

describe('PersonService', () => {
  let service: PersonService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()]
    });
    service = TestBed.inject(PersonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
