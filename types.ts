
export interface PatientRecord {
  id: string;
  serialNumber: number;
  roomNumber: string;
  gender: 'M' | 'F' | 'Other';
  therapy: string;
  name: string;
  mobile: string;
  arrivalDate: string;
  departureDate: string;
  remark: string;
  blockName?: string; // e.g., "Block No.1", "Vanprasth"
  diet?: string; // "Di." column seen in some sheets
  disease?: string; // For Block 7 Isolation/General Diagnosis
}

export interface TherapyVisit {
  id: string;
  patientId: string;
  patientName: string;
  roomNumber: string;
  blockName: string;
  therapistName: string;
  note: string;
  timestamp: string; // ISO String
}

export interface TherapyCode {
  code: string;
  description: string;
}

export interface BlockColorMapping {
  blockName: string;
  color: string; // Hex code or Tailwind class prefix
}

export type SortField = keyof PatientRecord;
export type SortOrder = 'asc' | 'desc';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}