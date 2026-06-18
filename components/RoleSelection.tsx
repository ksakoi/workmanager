"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Step = "choose" | "password";

export const RoleSelection = () => {
  const { selectRole, logout, user } = useAuth();
  const [step, setStep] = useState<Step>("choose");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGuest = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await selectRole("guest");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await selectRole("admin", password);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-xl font-bold">利用モードを選択</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            初回ログインのため、利用するモードを選んでください
          </p>
          {user?.email && (
            <p className="mt-2 text-xs text-muted-foreground">
              ログイン中: {user.email}
            </p>
          )}
        </div>

        {step === "choose" ? (
          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={() => {
                setError(null);
                setStep("password");
              }}
              disabled={submitting}
            >
              管理者
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={handleGuest}
              disabled={submitting}
            >
              ゲスト
            </Button>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleAdminSubmit}>
            <div>
              <Label htmlFor="admin-password">管理者パスワード</Label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
                className="mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setStep("choose");
                  setPassword("");
                  setError(null);
                }}
                disabled={submitting}
              >
                戻る
              </Button>
              <Button type="submit" className="flex-1" disabled={submitting}>
                確定
              </Button>
            </div>
          </form>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-destructive bg-destructive/10 p-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-6 border-t pt-4">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground"
            onClick={logout}
            disabled={submitting}
          >
            別のアカウントでログイン
          </Button>
        </div>
      </div>
    </div>
  );
};
