"use client";

import { useCallback, useEffect, useState } from "react";
import { subDays } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import {
  clockIn as clockInRecord,
  clockOut as clockOutRecord,
  getRecord,
  listRecordsInRange,
} from "@/lib/firestore/attendance";
import type { AttendanceRecord, AttendanceStatus } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  calculateWorkMinutes,
  firstClockIn,
  formatMinutes,
  formatTime,
  lastClockOut,
  todayKey,
} from "@/lib/utils/time";
import { WorkHoursChart } from "@/components/charts/WorkHoursChart";

const statusLabel: Record<AttendanceStatus, string> = {
  not_started: "未出勤",
  working: "勤務中",
  finished: "退勤済み",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [recent, setRecent] = useState<AttendanceRecord[]>([]);
  const [, setTick] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) return;
    const today = await getRecord(user.uid);
    setRecord(today);
    const from = subDays(new Date(), 6);
    const list = await listRecordsInRange(
      user.uid,
      from.toISOString().slice(0, 10),
      todayKey(),
    );
    setRecent(list);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  if (!user) return null;

  const sessions = record?.sessions ?? [];
  const status: AttendanceStatus = record?.status ?? "not_started";
  const liveMinutes = calculateWorkMinutes(sessions);

  const handle = async (fn: (uid: string) => Promise<void>) => {
    await fn(user.uid);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">ダッシュボード</h1>
        <p className="text-sm text-muted-foreground">{todayKey()}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>本日の打刻</CardTitle>
          <CardDescription>ステータス: {statusLabel[status]}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground">最初の出勤</div>
              <div className="text-lg font-semibold">
                {formatTime(firstClockIn(sessions))}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">最後の退勤</div>
              <div className="text-lg font-semibold">
                {formatTime(lastClockOut(sessions))}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">打刻回数</div>
              <div className="text-lg font-semibold">{sessions.length} 回</div>
            </div>
            <div>
              <div className="text-muted-foreground">実労働</div>
              <div className="text-lg font-semibold">
                {formatMinutes(liveMinutes)}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => handle(clockInRecord)}
              disabled={status === "working"}
            >
              出勤
            </Button>
            <Button
              onClick={() => handle(clockOutRecord)}
              variant="destructive"
              disabled={status !== "working"}
            >
              退勤
            </Button>
          </div>

          {sessions.length > 0 && (
            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              <div className="mb-2 text-xs font-medium text-muted-foreground">
                本日の打刻履歴
              </div>
              <ul className="space-y-1">
                {sessions.map((s, i) => (
                  <li key={i} className="flex justify-between">
                    <span>#{i + 1}</span>
                    <span className="tabular-nums">
                      {formatTime(s.clockIn)} - {formatTime(s.clockOut)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>直近7日間の勤務時間</CardTitle>
          </CardHeader>
          <CardContent>
            <WorkHoursChart records={recent} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>サマリー</CardTitle>
            <CardDescription>直近7日</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">勤務日数</div>
            <div className="text-2xl font-bold">
              {recent.filter((r) => (r.workMinutes ?? 0) > 0).length} 日
            </div>
            <div className="mt-4 text-sm text-muted-foreground">総勤務時間</div>
            <div className="text-2xl font-bold">
              {formatMinutes(
                recent.reduce((s, r) => s + (r.workMinutes ?? 0), 0),
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
