"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { listRecordsInRange } from "@/lib/firestore/attendance";
import type { AttendanceRecord } from "@/types";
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
import { exportRecordsToXlsx } from "@/lib/utils/export";

type Mode = "week" | "month";

export default function ReportsPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("month");
  const [cursor, setCursor] = useState<Date>(new Date());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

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
    if (!user) return;
    const list = await listRecordsInRange(
      user.uid,
      format(from, "yyyy-MM-dd"),
      format(to, "yyyy-MM-dd"),
    );
    setRecords(list);
  }, [user, from, to]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!user) return null;

  const totalMinutes = records.reduce((s, r) => s + (r.workMinutes ?? 0), 0);
  const workingDays = records.filter((r) => (r.workMinutes ?? 0) > 0).length;
  const avg = workingDays === 0 ? 0 : Math.round(totalMinutes / workingDays);
  const overtimeMinutes = records.reduce(
    (s, r) => s + Math.max(0, (r.workMinutes ?? 0) - 8 * 60),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">レポート</h1>
          <p className="text-sm text-muted-foreground">
            {format(from, "yyyy/MM/dd")} - {format(to, "yyyy/MM/dd")}
          </p>
        </div>
        <div className="flex gap-2">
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
            onClick={() =>
              exportRecordsToXlsx(records, `worklog_${format(from, "yyyyMM")}`)
            }
          >
            Excel 出力
          </Button>
        </div>
      </div>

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
          <CardTitle>明細</CardTitle>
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
