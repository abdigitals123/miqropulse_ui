import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PatientEditComponentComponent } from './patient-edit.component.component';

describe('PatientEditComponentComponent', () => {
  let component: PatientEditComponentComponent;
  let fixture: ComponentFixture<PatientEditComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientEditComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientEditComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
