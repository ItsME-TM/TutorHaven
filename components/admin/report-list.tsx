import { Button } from "@/components/ui/button";
import { closeReport } from "@/app/(account)/admin/actions";
import { REPORT_REASONS } from "@/lib/validation/tutor";

export type ReportRow = {
  id: string;
  reason: string;
  details: string;
  reporter_contact: string;
  status: string;
  created_at: string;
};

export function ReportList({ reports, back }: { reports: ReportRow[]; back: string }) {
  if (reports.length === 0) {
    return <p className="text-sm text-muted-foreground">No reports.</p>;
  }
  return (
    <ul className="flex flex-col divide-y">
      {reports.map((report) => (
        <li key={report.id} className="flex flex-col gap-1 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">
              {REPORT_REASONS[report.reason as keyof typeof REPORT_REASONS] ?? report.reason}
            </span>
            <span className="text-xs text-muted-foreground">
              {report.status} · {new Date(report.created_at).toLocaleString("en-LK")}
            </span>
          </div>
          {report.details && <p className="whitespace-pre-line">{report.details}</p>}
          {report.reporter_contact && (
            <p className="text-xs text-muted-foreground">Contact: {report.reporter_contact}</p>
          )}
          {report.status === "open" && (
            <form action={closeReport}>
              <input type="hidden" name="id" value={report.id} />
              <input type="hidden" name="back" value={back} />
              <Button type="submit" size="sm" variant="outline">
                Close report
              </Button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
