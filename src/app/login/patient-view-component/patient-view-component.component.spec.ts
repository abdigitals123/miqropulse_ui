import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PatientViewComponentComponent } from './patient-view-component.component';

describe('PatientViewComponentComponent', () => {
  let component: PatientViewComponentComponent;
  let fixture: ComponentFixture<PatientViewComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientViewComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientViewComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
