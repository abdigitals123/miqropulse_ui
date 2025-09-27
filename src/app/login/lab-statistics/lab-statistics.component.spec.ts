import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabStatisticsComponent } from './lab-statistics.component';

describe('LabStatisticsComponent', () => {
  let component: LabStatisticsComponent;
  let fixture: ComponentFixture<LabStatisticsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabStatisticsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabStatisticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
