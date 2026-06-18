"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { eachDayOfInterval, format, subDays } from "date-fns";
import type { AttendanceRecord } from "@/types";

interface Props {
  records: AttendanceRecord[];
}

export const WorkHoursChart = ({ records }: Props) => {
  const today = new Date();
  const days = eachDayOfInterval({ start: subDays(today, 6), end: today });
  const byDate = new Map(records.map((r) => [r.date, r.workMinutes]));

  const data = days.map((d) => {
    const key = format(d, "yyyy-MM-dd");
    return {
      label: format(d, "M/d"),
      hours: Math.round(((byDate.get(key) ?? 0) / 60) * 10) / 10,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" />
        <YAxis unit="h" />
        <Tooltip formatter={(v: number) => `${v} 時間`} />
        <Bar dataKey="hours" fill="hsl(222.2 47.4% 11.2%)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};
