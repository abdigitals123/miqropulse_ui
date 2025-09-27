import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewtestreportComponent } from './viewtestreport.component';

describe('ViewtestreportComponent', () => {
  let component: ViewtestreportComponent;
  let fixture: ComponentFixture<ViewtestreportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewtestreportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewtestreportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
