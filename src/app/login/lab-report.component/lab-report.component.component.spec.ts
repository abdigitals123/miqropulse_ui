import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabReportComponentComponent } from './lab-report.component.component';

describe('LabReportComponentComponent', () => {
  let component: LabReportComponentComponent;
  let fixture: ComponentFixture<LabReportComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabReportComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabReportComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
