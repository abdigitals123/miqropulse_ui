import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MedicineEditComponentComponent } from './medicine-edit.component.component';

describe('MedicineEditComponentComponent', () => {
  let component: MedicineEditComponentComponent;
  let fixture: ComponentFixture<MedicineEditComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicineEditComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedicineEditComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
