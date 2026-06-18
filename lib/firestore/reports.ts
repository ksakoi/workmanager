import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { DailyReport } from "@/types";
import { todayKey } from "@/lib/utils/time";

const reportsCol = (userId: string) =>
  collection(db, "dailyReports", userId, "reports");

const reportRef = (userId: string, date: string) =>
  doc(db, "dailyReports", userId, "reports", date);

export const getReport = async (
  userId: string,
  date: string = todayKey(),
): Promise<DailyReport | null> => {
  const snap = await getDoc(reportRef(userId, date));
  return snap.exists() ? (snap.data() as DailyReport) : null;
};

export const saveReport = async (
  userId: string,
  date: string,
  content: string,
  note: string,
): Promise<void> => {
  await setDoc(
    reportRef(userId, date),
    {
      date,
      content,
      note,
      updatedAt: serverTimestamp() as unknown as Timestamp,
    },
    { merge: true },
  );
};

export const listReports = async (userId: string): Promise<DailyReport[]> => {
  const q = query(reportsCol(userId), orderBy("date", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as DailyReport);
};
