import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ServerService } from '../server.service';
import { Ireports } from '../ireports';
import { Ireportdata } from '../ireportdata';

@Component({
  selector: 'app-add-report',
   standalone: false,
  templateUrl: './add-report.component.html',
  styleUrl: './add-report.component.css'
})
export class AddReportComponent {
   reportdata: Ireportdata[] = [];
  reports: Ireports[] = [];
  availableSampleTypes: string[] = ['Blood', 'Urine', 'Saliva', 'Tissue'];

  selectedType: string = '';
  manualSampleType: string = '';
  showOtherInput: boolean = false;
  reportData: Ireportdata = {
    entryDate: '',
    patientName: '',
    patientId: '',
    gender: '',
    age: null!,
    contactNumber: '',
    email: '',
    address: '',
    testName: '',
    sampleDateTime: '',
    sampleType: '',
    referredBy: '',
    testAmount: null,
    tests: [],
   amountPaid: undefined,   // ✅ no default value
  amountDue: undefined
  };

  selectedTests: { testName: string; testAmount: number }[] = [];
  totalAmount: number = 0;
  customTestName: string = '';
  testName: string = '';
  isSubmitting: boolean = false;
  generatingId: boolean = false;

  constructor(private serverservice: ServerService, private router: Router) { }

addTest() {
  if (!this.testName) return;

  this.serverservice.getTestAmount(this.testName).subscribe({
    next: (res) => {
      const amount = Number(res.amount);  // ✅ Ensure it's a number
      const test = { testName: this.testName, testAmount: amount };
      const exists = this.selectedTests.some(t => t.testName === this.testName);

      if (!exists) {
        this.selectedTests.push(test);
        this.updateTotalAmount();
      } else {
        alert('Test already added');
      }
      this.testName = '';
    },
    error: (err) => {
      console.error('Failed to fetch test amount', err);
    }
  });
}


  removeTest(index: number) {
    this.selectedTests.splice(index, 1);
    this.updateTotalAmount();
  }

updateTotalAmount() {
  this.totalAmount = this.selectedTests.reduce(
    (sum: number, t) => sum + t.testAmount,
    0
  );
  this.reportData.tests = this.selectedTests;
  this.reportData.testAmount = this.totalAmount;

  this.updateDueAmount(); // ✅ auto-update due
}


  generatePatientId() {
    this.generatingId = true;
    this.serverservice.generatePatientId().subscribe({
      next: (res) => {
        this.reportData.patientId = res.patientId;
        this.generatingId = false;
      },
      error: (err) => {
        alert('Error generating Patient ID');
        console.error(err);
        this.generatingId = false;
      }
    });
  }
  billReady: boolean = false; // 🔥 Show Generate Bill button after submit
  today: string = new Date().toISOString().split('T')[0];
  onSubmit() {
    if (!this.reportData.entryDate) {
      this.reportData.entryDate = this.today;  // Default to today's date only if empty
    }

    this.reportData.sampleType = this.selectedSampleTypes.join(', ');
    this.isSubmitting = true;

    this.serverservice.addReport(this.reportData).subscribe({
      next: (res) => {
        alert('✅ Report added successfully!');
        this.billReady = true;
      },
      error: (err) => {
        alert('❌ Failed to add report. Please try again.');
        console.error(err);
        this.isSubmitting = false;
      }
    });
  }

  generateBill() {
    if (!this.reportData.patientId || this.reportData.patientId.trim() === '') {
      alert('❌ Patient ID not available. Cannot generate bill.');
      return;
    }

    console.log('Navigating to bill for patientId:', this.reportData.patientId);

    this.router.navigate(['/view-bill', this.reportData.patientId]);
  }


  selectedSampleTypes: string[] = [];
  sampleType: string = '';

  addSampleType() {
    if (this.sampleType && !this.selectedSampleTypes.includes(this.sampleType)) {
      this.selectedSampleTypes.push(this.sampleType);
    } else if (this.selectedSampleTypes.includes(this.sampleType)) {
      alert('Sample type already added');
    }
    this.sampleType = ''; // Reset dropdown after selection
  }

  removeSampleType(index: number) {
    this.selectedSampleTypes.splice(index, 1);
  }
  availableTests = [
    'Fasting Blood Sugar (FBS)',
    'Post Prandial Blood Sugar (PPBS)',
    'Random Blood Sugar (RBS)',
    'HbA1c (Glycated Hemoglobin)',

    // 🔹 Thyroid Tests
    'Thyroid Stimulating Hormone (TSH)',
    'Triiodothyronine (T3 Total)',
    'Thyroxine (T4 Total)',
    // 'Thyroid Profile (T3, T4, TSH)',

    // 🔹 Lipid & Heart Health
    // 'Lipid Profile (Total Cholesterol, VLDL, HDL, LDL, Triglycerides)',
    // 'Total Cholesterol',
    'LDL Cholesterol',
   // 'HDL Cholesterol',
    // 'Triglycerides',

    // 🔹 Kidney Function Tests
    'Creatinine',
    'Blood Urea',
    'Blood Urea Nitrogen (BUN)',
    // 'Urine Routine Examination',

    // 🔹 Liver Function Tests
    // 'Liver Function Test (LFT)',
    'Bilirubin (Total, Direct, Indirect)',
    // 'SGPT (ALT)',
    // 'SGOT (AST)',
    // 'Alkaline Phosphatase',

    // 🔹 Complete Blood Tests
    // 'Complete Blood Count (CBC)',
    // 'Complete Blood Picture (Hb, PCV, MCV, RBC, WBC, Platelet Count)',

    // 🔹 Vitamins
    'Vitamin D (25-Hydroxy)',
    /*
    'Vitamin B12',*/

    // 🔹 General & Imaging
    'Urine Test',
    'X-Ray',
    'Ultrasound Abdomen',
    'Electrocardiogram (ECG)',

    // 🔹 Others
    'Dengue NS1 Antigen',
    'Malaria Antigen',
    'HIV Screening',
    'Hepatitis B Surface Antigen (HBsAg)',

    //'Hemoglobin (Hb)', 'PCV', 'MCV', 'RBC Count', 'WBC Count', 'Platelet Count',

    // 🔹 Fallback
    'Other'
  ];

  sampleTypes = ['Blood', 'Urine', 'Saliva', 'Other'];

  customTestAmount: number | null = null;
  showCustomTestInput: boolean = false;

  onTestChange() {
    if (this.testName === 'Other') {
      this.showCustomTestInput = true;
    } else if (this.testName) {
      this.showCustomTestInput = false;
      this.addTest(); // For regular tests
    }
  }

 addCustomTest() {
  if (!this.customTestName.trim()) {
    alert('❌ Please enter a valid custom test name.');
    return;
  }

  if (this.customTestAmount === null || this.customTestAmount <= 0) {
    alert('❌ Please enter a valid custom test amount.');
    return;
  }

  const exists = this.selectedTests.some(
    t => t.testName.toLowerCase() === this.customTestName.toLowerCase()
  );
  if (exists) {
    alert('⚠️ Test already added.');
    return;
  }

  const test = {
    testName: this.customTestName.trim(),
    testAmount: Number(this.customTestAmount)   // ✅ Ensure number
  };
  this.selectedTests.push(test);

  this.updateTotalAmount();
  this.customTestName = '';
  this.customTestAmount = null;
  this.testName = '';
  this.showCustomTestInput = false;
}




 updateDueAmount(): void {
  const paid = this.reportData.amountPaid ?? 0;
  this.reportData.amountDue = Math.max(this.totalAmount - paid, 0);  // avoid negative due
}


  // ✅ Handle referred by change
  onReferredByChange(): void {
    this.showDoctorFields = this.reportData.referredBy === 'Doctor';
    this.showHealthcareFields = this.reportData.referredBy === 'Healthcare Provider';
    this.showLabFields = this.reportData.referredBy === 'Lab';

    // Clear unused fields when changing type
    if (!this.showDoctorFields) {
      this.reportData.refdoctorName = '';
      this.reportData.hospitalName = '';
    }
    if (!this.showHealthcareFields) {
      this.reportData.healthcareProvider = '';
    }
    if (!this.showLabFields) {
      this.reportData.labName = '';
      this.reportData.labPerson = '';
    }
  }

  addManualSampleType(): void {
    const trimmedType = this.manualSampleType.trim();
    if (trimmedType && !this.selectedSampleTypes.includes(trimmedType)) {
      this.selectedSampleTypes.push(trimmedType);
      this.manualSampleType = ''; // clear input
    }
  }

  onSampleTypeChange(): void {
    if (this.selectedType === 'Other') {
      this.showOtherInput = true;
    } else {
      this.showOtherInput = false;
      this.addSampleType(); // Add immediately if not 'Other'
    }
  }

  hasCustomTests(): boolean {
    return this.selectedTests.some(
      t => !this.availableTests.includes(t.testName)
    );
  }

  showDoctorFields = false;
  showHealthcareFields = false;
  showLabFields = false;



currentDateTime: string = '';

ngOnInit(): void {
  const now = new Date();
  this.currentDateTime = now.toISOString().slice(0, 16); // ✅ Allows past and present, blocks future
}
 searchInput: string = '';
  reportForm = {
    patientName: '',
    contactNumber: '',
    patientId: '',
    gender: '',
    age: '',
    address: ''
  };

checkPatient() {
    this.serverservice.getPatientByIdOrMobile(this.searchInput).subscribe({
      next: (res) => {
        if (res.status === 'OLD') {
          const p = res.patient;
          this.reportData.patientName = p.patientName;
          this.reportData.contactNumber = p.contactNumber;
          this.reportData.patientId = p.patientId;
          this.reportData.gender = p.gender;
          this.reportData.age = p.age;
          this.reportData.address = p.address;


          alert('🔁 Existing patient details loaded');
        } else {
          alert('🆕 New patient');
        }
      },
      error: () => {
        alert('❌ Error fetching patient');
      }
    });
  }


}
