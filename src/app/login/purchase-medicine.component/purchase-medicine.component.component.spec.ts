import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseMedicineComponentComponent } from './purchase-medicine.component.component';

describe('PurchaseMedicineComponentComponent', () => {
  let component: PurchaseMedicineComponentComponent;
  let fixture: ComponentFixture<PurchaseMedicineComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseMedicineComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseMedicineComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
