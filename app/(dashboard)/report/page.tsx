"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  getReport,
  listReports,
  saveReport,
} from "@/lib/firestore/reports";
import { getRecord, listRecordsInRange } from "@/lib/firestore/attendance";
import type { AttendanceRecord, DailyReport } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  firstClockIn,
  formatTime,
  lastClockOut,
  todayKey,
} from "@/lib/utils/time";
import { cn } from "@/lib/utils";

type Tab = "input" | "list";

export default function ReportPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("input");

  const [date, setDate] = useState(todayKey());
  const [content, setContent] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const [reports, setReports] = useState<DailyReport[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
  const [attendanceMap, setAttendanceMap] = useState<
    Record<string, AttendanceRecord>
  >({});

  useEffect(() => {
    (async () => {
      if (!user || tab !== "input") return;
      const [r, a] = await Promise.all([
        getReport(user.uid, date),
        getRecord(user.uid, date),
      ]);
      setContent(r?.content ?? "");
      setNote(r?.note ?? "");
      setAttendance(a);
      setSavedAt(null);
    })();
  }, [user, date, tab]);

  const refreshList = useCallback(async () => {
    if (!user) return;
    setListLoading(true);
    const list = await listReports(user.uid);
    setReports(list);
    if (list.length > 0) {
      const dates = list.map((r) => r.date).sort();
      const records = await listRecordsInRange(
        user.uid,
        dates[0],
        dates[dates.length - 1],
      );
      setAttendanceMap(
        Object.fromEntries(records.map((r) => [r.date, r])),
      );
    } else {
      setAttendanceMap({});
    }
    setListLoading(false);
  }, [user]);

  useEffect(() => {
    if (tab === "list") refreshList();
  }, [tab, refreshList]);

  if (!user) return null;

  const onSave = async () => {
    setSaving(true);
    await saveReport(user.uid, date, content, note);
    setSavedAt(new Date().toLocaleTimeString("ja-JP"));
    setSaving(false);
  };

  const openInEditor = (d: string) => {
    setDate(d);
    setTab("input");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">日報</h1>
        <p className="text-sm text-muted-foreground">
          作業内容を記録・参照します
        </p>
      </div>

      <div className="flex gap-1 border-b">
        <TabButton active={tab === "input"} onClick={() => setTab("input")}>
          入力
        </TabButton>
        <TabButton active={tab === "list"} onClick={() => setTab("list")}>
          参照
        </TabButton>
      </div>

      {tab === "input" ? (
        <Card>
          <CardHeader>
            <CardTitle>日報</CardTitle>
            <CardDescription>過去日付の編集も可能</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="date">対象日</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-fit"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 rounded-md border bg-muted/40 p-3 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">勤務開始</div>
                <div className="text-lg font-semibold tabular-nums">
                  {formatTime(
                    attendance ? firstClockIn(attendance.sessions) : null,
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">勤務終了</div>
                <div className="text-lg font-semibold tabular-nums">
                  {formatTime(
                    attendance ? lastClockOut(attendance.sessions) : null,
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">作業内容</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
                placeholder="今日の作業内容を記入..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">備考・メモ</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={onSave} disabled={saving}>
                {saving ? "保存中..." : "保存"}
              </Button>
              {savedAt && (
                <span className="text-sm text-muted-foreground">
                  保存しました（{savedAt}）
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>過去の日報</CardTitle>
            <CardDescription>新しい順に表示</CardDescription>
          </CardHeader>
          <CardContent>
            {listLoading ? (
              <div className="py-6 text-sm text-muted-foreground">
                読み込み中...
              </div>
            ) : reports.length === 0 ? (
              <div className="py-6 text-sm text-muted-foreground">
                日報がまだありません
              </div>
            ) : (
              <ul className="divide-y">
                {reports.map((r) => {
                  const rec = attendanceMap[r.date];
                  const start = rec ? firstClockIn(rec.sessions) : null;
                  const end = rec ? lastClockOut(rec.sessions) : null;
                  return (
                  <li key={r.date} className="py-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="font-semibold tabular-nums">{r.date}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          勤務 {formatTime(start)} - {formatTime(end)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openInEditor(r.date)}
                      >
                        編集
                      </Button>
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
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

const TabButton = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={cn(
      "-mb-px border-b-2 px-4 py-2 text-sm transition-colors",
      active
        ? "border-primary font-medium text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    )}
  >
    {children}
  </button>
);
