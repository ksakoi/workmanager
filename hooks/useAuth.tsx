"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { ensureUserDoc } from "@/lib/firestore/attendance";
import {
  getUserProfile,
  setUserRole as persistUserRole,
} from "@/lib/firestore/users";
import { ADMIN_PASSWORD } from "@/lib/constants";
import type { UserRole } from "@/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  role: UserRole | null;
  isAdmin: boolean;
  needsRoleSelection: boolean;
  selectRole: (role: UserRole, password?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) {
        setRole(null);
        setProfileLoading(false);
        return;
      }
      setProfileLoading(true);
      await ensureUserDoc(u.uid, {
        email: u.email ?? "",
        displayName: u.displayName ?? "",
        photoURL: u.photoURL ?? "",
      });
      const profile = await getUserProfile(u.uid);
      setRole(profile?.role ?? null);
      setProfileLoading(false);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
    setRole(null);
  };

  const selectRole = useCallback(
    async (newRole: UserRole, password?: string) => {
      if (!user) throw new Error("ログインしていません");
      if (newRole === "admin" && password !== ADMIN_PASSWORD) {
        throw new Error("管理者パスワードが正しくありません");
      }
      await persistUserRole(user.uid, newRole);
      setRole(newRole);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading: authLoading || (!!user && profileLoading),
      role,
      isAdmin: role === "admin",
      needsRoleSelection: !!user && !profileLoading && role === null,
      selectRole,
      signInWithGoogle,
      logout,
    }),
    [user, authLoading, profileLoading, role, selectRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
