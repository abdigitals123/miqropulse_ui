import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PharmacycomponentComponent } from './pharmacycomponent.component';

describe('PharmacycomponentComponent', () => {
  let component: PharmacycomponentComponent;
  let fixture: ComponentFixture<PharmacycomponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PharmacycomponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PharmacycomponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
