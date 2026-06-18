import type { Timestamp } from "firebase/firestore";

export type AttendanceStatus = "not_started" | "working" | "finished";

export interface WorkSession {
  clockIn: Timestamp;
  clockOut: Timestamp | null;
}

export interface AttendanceRecord {
  date: string;
  sessions: WorkSession[];
  status: AttendanceStatus;
  workMinutes: number;
}

export interface DailyReport {
  date: string;
  content: string;
  note: string;
  updatedAt: Timestamp;
}

export type UserRole = "admin" | "guest";

export interface UserProfile {
  email: string;
  displayName: string;
  photoURL: string;
  role?: UserRole;
  createdAt: Timestamp;
}
