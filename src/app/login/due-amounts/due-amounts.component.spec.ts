import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DueAmountsComponent } from './due-amounts.component';

describe('DueAmountsComponent', () => {
  let component: DueAmountsComponent;
  let fixture: ComponentFixture<DueAmountsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DueAmountsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DueAmountsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
