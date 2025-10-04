import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SampletrackingComponent } from './sampletracking.component';

describe('SampletrackingComponent', () => {
  let component: SampletrackingComponent;
  let fixture: ComponentFixture<SampletrackingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SampletrackingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SampletrackingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
