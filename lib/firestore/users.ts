import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { UserProfile, UserRole } from "@/types";

export interface UserWithId extends UserProfile {
  id: string;
}

export const listAllUsers = async (): Promise<UserWithId[]> => {
  const q = query(collection(db, "users"), orderBy("email"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as UserProfile) }));
};

export const getUserProfile = async (
  userId: string,
): Promise<UserProfile | null> => {
  const snap = await getDoc(doc(db, "users", userId));
  return snap.exists() ? (snap.data() as UserProfile) : null;
};

export const setUserRole = async (
  userId: string,
  role: UserRole,
): Promise<void> => {
  await updateDoc(doc(db, "users", userId), { role });
};
