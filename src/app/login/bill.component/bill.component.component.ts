import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-bill.component',
  standalone: true,
  imports: [CommonModule],
    templateUrl: './bill.component.component.html',
  styleUrl: './bill.component.component.css'
})
export class BillComponentComponent {
 @Input() branchName = 'Main Branch';
  @Input() billNo!: string;
  @Input() billDate!: string;
  @Input() customerName!: string;
  @Input() customerPhone!: string;
  @Input() items: { name: string; price: number; qty: number }[] = [];
  @Input() subtotal = 0;
  @Input() discount = 0;
  @Input() gst = 0;
  @Input() total = 0;
  
}
