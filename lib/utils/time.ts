import { format } from "date-fns";
import type { Timestamp } from "firebase/firestore";
import type { AttendanceStatus, WorkSession } from "@/types";

export const todayKey = (d: Date = new Date()): string =>
  format(d, "yyyy-MM-dd");

export const formatTime = (ts: Timestamp | null): string => {
  if (!ts) return "--:--";
  return format(ts.toDate(), "HH:mm");
};

export const formatMinutes = (minutes: number): string => {
  const sign = minutes < 0 ? "-" : "";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}時間${m.toString().padStart(2, "0")}分`;
};

export const calculateWorkMinutes = (
  sessions: WorkSession[],
  now: Date = new Date(),
): number =>
  sessions.reduce((total, s) => {
    const end = s.clockOut ? s.clockOut.toDate() : now;
    const ms = end.getTime() - s.clockIn.toDate().getTime();
    return total + Math.max(0, Math.floor(ms / 60000));
  }, 0);

export const deriveStatus = (sessions: WorkSession[]): AttendanceStatus => {
  if (sessions.length === 0) return "not_started";
  return sessions.some((s) => !s.clockOut) ? "working" : "finished";
};

export const firstClockIn = (sessions: WorkSession[]): Timestamp | null =>
  sessions[0]?.clockIn ?? null;

export const lastClockOut = (sessions: WorkSession[]): Timestamp | null => {
  if (sessions.length === 0) return null;
  if (sessions.some((s) => !s.clockOut)) return null;
  return sessions[sessions.length - 1].clockOut;
};

export const formatSessions = (sessions: WorkSession[]): string =>
  sessions
    .map((s) => `${formatTime(s.clockIn)}-${formatTime(s.clockOut)}`)
    .join(" / ");
