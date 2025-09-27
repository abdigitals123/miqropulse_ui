export interface Ireportdata {
    id?: number;
  entryDate: string;
  patientName: string;
  patientId: string;
  gender: string;
  age: number | null;  contactNumber: string;
   email: string;
  address: string;
  testName: string;
  sampleDateTime: string;
  sampleType: string;
  referredBy: string;
  testAmount: number | null;
  
  
  result?: string;
  units?: string;
  normalRange?: string;
  doctorComments?: string;
  doctorName?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;

  // ✅ These are per-report, not per-test
  refdoctorName?:string;
  hospitalName?: string;
  healthcareProvider?: string;
  labName?: string;
  labPerson?: string;

  tests: {
    testName: string;
    testAmount: number;
    result?: string;
    unit?: string;
    normalRange?: string;
  }[];

  amountPaid?: number;
  amountDue?: number;
}
