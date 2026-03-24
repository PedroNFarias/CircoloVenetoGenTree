import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RelationsList } from './relations-list';

describe('RelationsList', () => {
  let component: RelationsList;
  let fixture: ComponentFixture<RelationsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RelationsList],
    }).compileComponents();

    fixture = TestBed.createComponent(RelationsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
