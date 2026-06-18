"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { listRecordsInRange } from "@/lib/firestore/attendance";
import { listReports } from "@/lib/firestore/reports";
import { listAllUsers, type UserWithId } from "@/lib/firestore/users";
import type { AttendanceRecord, DailyReport } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  firstClockIn,
  formatMinutes,
  formatSessions,
  formatTime,
  lastClockOut,
} from "@/lib/utils/time";
import { exportUserDataToXlsx } from "@/lib/utils/export";

type Mode = "week" | "month";

export default function AdminUserDetailPage() {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const params = useParams<{ userId: string }>();
  const userId = params?.userId;

  const [targetUser, setTargetUser] = useState<UserWithId | null>(null);
  const [mode, setMode] = useState<Mode>("month");
  const [cursor, setCursor] = useState<Date>(new Date());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace("/");
  }, [user, loading, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin || !userId) return;
    (async () => {
      const all = await listAllUsers();
      setTargetUser(all.find((u) => u.id === userId) ?? null);
    })();
  }, [isAdmin, userId]);

  const { from, to } = useMemo(() => {
    if (mode === "week") {
      return {
        from: startOfWeek(cursor, { weekStartsOn: 1 }),
        to: endOfWeek(cursor, { weekStartsOn: 1 }),
      };
    }
    return { from: startOfMonth(cursor), to: endOfMonth(cursor) };
  }, [mode, cursor]);

  const refresh = useCallback(async () => {
    if (!isAdmin || !userId) return;
    setError(null);
    try {
      const [rec, rep] = await Promise.all([
        listRecordsInRange(
          userId,
          format(from, "yyyy-MM-dd"),
          format(to, "yyyy-MM-dd"),
        ),
        listReports(userId),
      ]);
      setRecords(rec);
      setReports(
        rep.filter(
          (r) =>
            r.date >= format(from, "yyyy-MM-dd") &&
            r.date <= format(to, "yyyy-MM-dd"),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [isAdmin, userId, from, to]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!isAdmin || !userId) return null;

  const totalMinutes = records.reduce((s, r) => s + (r.workMinutes ?? 0), 0);
  const workingDays = records.filter((r) => (r.workMinutes ?? 0) > 0).length;
  const avg = workingDays === 0 ? 0 : Math.round(totalMinutes / workingDays);
  const overtimeMinutes = records.reduce(
    (s, r) => s + Math.max(0, (r.workMinutes ?? 0) - 8 * 60),
    0,
  );

  const exportName = `${targetUser?.email ?? userId}_${format(from, "yyyyMM")}`;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="text-xs text-muted-foreground hover:underline"
          >
            ← 一覧に戻る
          </Link>
          <h1 className="mt-1 text-2xl font-bold">
            {targetUser?.displayName || targetUser?.email || userId}
          </h1>
          <p className="text-sm text-muted-foreground">
            {targetUser?.email ?? userId} ・{" "}
            {format(from, "yyyy/MM/dd")} - {format(to, "yyyy/MM/dd")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={mode === "week" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("week")}
          >
            週次
          </Button>
          <Button
            variant={mode === "month" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("month")}
          >
            月次
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const d = new Date(cursor);
              if (mode === "week") d.setDate(d.getDate() - 7);
              else d.setMonth(d.getMonth() - 1);
              setCursor(d);
            }}
          >
            ←
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const d = new Date(cursor);
              if (mode === "week") d.setDate(d.getDate() + 7);
              else d.setMonth(d.getMonth() + 1);
              setCursor(d);
            }}
          >
            →
          </Button>
          <Button
            size="sm"
            onClick={() => exportUserDataToXlsx(records, reports, exportName)}
          >
            Excel 出力
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <SummaryCard label="総工数" value={formatMinutes(totalMinutes)} />
        <SummaryCard label="平均勤務" value={formatMinutes(avg)} />
        <SummaryCard label="勤務日数" value={`${workingDays} 日`} />
        <SummaryCard
          label="残業（参考）"
          value={formatMinutes(overtimeMinutes)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>勤務ログ</CardTitle>
          <CardDescription>対象期間の打刻</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">日付</th>
                  <th className="py-2 pr-4">最初の出勤</th>
                  <th className="py-2 pr-4">最後の退勤</th>
                  <th className="py-2 pr-4">打刻回数</th>
                  <th className="py-2 pr-4">打刻履歴</th>
                  <th className="py-2 pr-4">実労働</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-muted-foreground">
                      データがありません
                    </td>
                  </tr>
                ) : (
                  records
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((r) => (
                      <tr key={r.date} className="border-t">
                        <td className="py-2 pr-4">{r.date}</td>
                        <td className="py-2 pr-4 tabular-nums">
                          {formatTime(firstClockIn(r.sessions ?? []))}
                        </td>
                        <td className="py-2 pr-4 tabular-nums">
                          {formatTime(lastClockOut(r.sessions ?? []))}
                        </td>
                        <td className="py-2 pr-4">
                          {(r.sessions ?? []).length}
                        </td>
                        <td className="py-2 pr-4 tabular-nums text-xs">
                          {formatSessions(r.sessions ?? [])}
                        </td>
                        <td className="py-2 pr-4">
                          {formatMinutes(r.workMinutes ?? 0)}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>日報</CardTitle>
          <CardDescription>対象期間の日報（新しい順）</CardDescription>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <div className="py-6 text-sm text-muted-foreground">
              日報がありません
            </div>
          ) : (
            <ul className="divide-y">
              {reports.map((r) => (
                <li key={r.date} className="py-4">
                  <div className="mb-2 font-semibold tabular-nums">
                    {r.date}
                  </div>
                  {r.content && (
                    <pre className="whitespace-pre-wrap font-sans text-sm">
                      {r.content}
                    </pre>
                  )}
                  {r.note && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      備考: {r.note}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const SummaryCard = ({ label, value }: { label: string; value: string }) => (
  <Card>
    <CardHeader className="pb-2">
      <CardDescription>{label}</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
    </CardContent>
  </Card>
);
