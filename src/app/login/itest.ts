export interface Itest {
     testName: string;
  result: string;
  notes: string;
  unit: string;
  range: string;
   status?: string;       // e.g. 'Completed', 'Pending'
  lab_type?: string;  

}
