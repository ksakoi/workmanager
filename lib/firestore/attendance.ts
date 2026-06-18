import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AttendanceRecord, WorkSession } from "@/types";
import { calculateWorkMinutes, deriveStatus, todayKey } from "@/lib/utils/time";

const recordsCol = (userId: string) =>
  collection(db, "attendance", userId, "records");

const recordRef = (userId: string, date: string) =>
  doc(db, "attendance", userId, "records", date);

export const getRecord = async (
  userId: string,
  date: string = todayKey(),
): Promise<AttendanceRecord | null> => {
  const snap = await getDoc(recordRef(userId, date));
  return snap.exists() ? (snap.data() as AttendanceRecord) : null;
};

export const clockIn = async (userId: string): Promise<void> => {
  const date = todayKey();
  const now = Timestamp.now();
  const existing = await getRecord(userId, date);

  if (existing?.sessions?.some((s) => !s.clockOut)) return;

  const sessions: WorkSession[] = [
    ...(existing?.sessions ?? []),
    { clockIn: now, clockOut: null },
  ];
  const workMinutes = calculateWorkMinutes(sessions);
  const data: AttendanceRecord = {
    date,
    sessions,
    status: deriveStatus(sessions),
    workMinutes,
  };
  await setDoc(recordRef(userId, date), data);
};

export const clockOut = async (userId: string): Promise<void> => {
  const date = todayKey();
  const record = await getRecord(userId, date);
  if (!record) return;
  const openIdx = record.sessions.findIndex((s) => !s.clockOut);
  if (openIdx === -1) return;

  const now = Timestamp.now();
  const sessions = record.sessions.map((s, i) =>
    i === openIdx ? { clockIn: s.clockIn, clockOut: now } : s,
  );
  const workMinutes = calculateWorkMinutes(sessions);
  await updateDoc(recordRef(userId, date), {
    sessions,
    status: deriveStatus(sessions),
    workMinutes,
  });
};

export const updateSession = async (
  userId: string,
  date: string,
  index: number,
  patch: Partial<WorkSession>,
): Promise<void> => {
  const record = await getRecord(userId, date);
  if (!record) return;
  const sessions = record.sessions.map((s, i) =>
    i === index ? { ...s, ...patch } : s,
  );
  const workMinutes = calculateWorkMinutes(sessions);
  await updateDoc(recordRef(userId, date), {
    sessions,
    status: deriveStatus(sessions),
    workMinutes,
  });
};

export const listRecordsInRange = async (
  userId: string,
  fromDate: string,
  toDate: string,
): Promise<AttendanceRecord[]> => {
  const q = query(
    recordsCol(userId),
    where("date", ">=", fromDate),
    where("date", "<=", toDate),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AttendanceRecord);
};

export const ensureUserDoc = async (
  userId: string,
  profile: { email: string; displayName: string; photoURL: string },
): Promise<void> => {
  const ref = doc(db, "users", userId);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, { ...profile, createdAt: serverTimestamp() });
};
