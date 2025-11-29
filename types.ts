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

export type SortField = keyof PatientRecord;
export type SortOrder = 'asc' | 'desc';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}