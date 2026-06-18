import * as XLSX from "xlsx";
import type { AttendanceRecord, DailyReport } from "@/types";
import {
  firstClockIn,
  formatSessions,
  formatTime,
  lastClockOut,
} from "@/lib/utils/time";

const buildAttendanceSheet = (records: AttendanceRecord[]) => {
  const rows = records
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({
      日付: r.date,
      最初の出勤: formatTime(firstClockIn(r.sessions ?? [])),
      最後の退勤: formatTime(lastClockOut(r.sessions ?? [])),
      打刻回数: (r.sessions ?? []).length,
      打刻履歴: formatSessions(r.sessions ?? []),
      "実労働時間(分)": r.workMinutes ?? 0,
    }));
  return XLSX.utils.json_to_sheet(rows);
};

const buildReportSheet = (reports: DailyReport[]) => {
  const rows = reports
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({
      日付: r.date,
      作業内容: r.content ?? "",
      備考: r.note ?? "",
    }));
  return XLSX.utils.json_to_sheet(rows);
};

export const exportRecordsToXlsx = (
  records: AttendanceRecord[],
  filename: string,
) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildAttendanceSheet(records), "勤務記録");
  XLSX.writeFile(wb, `${filename}.xlsx`);
};

export const exportUserDataToXlsx = (
  records: AttendanceRecord[],
  reports: DailyReport[],
  filename: string,
) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildAttendanceSheet(records), "勤務記録");
  XLSX.utils.book_append_sheet(wb, buildReportSheet(reports), "日報");
  XLSX.writeFile(wb, `${filename}.xlsx`);
};
