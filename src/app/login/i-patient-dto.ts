export interface IPatientDto {
    id?: number;                 // if your DB autoincrement id exists
  patientId: string;           // human-readable 12-digit or similar
  patientName: string;
  gender?: string | null;
  age?: number | null;
  contactNumber?: string | null;
  email?: string | null;
  address?: string | null;
  dob?: string | null;         // 'YYYY-MM-DD'
  allergies?: string | null;
  last_visit?: string | null;  // API snake_case
}
