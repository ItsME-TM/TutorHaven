import { Field, Select, TextInput } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { clearRecheck, setTutorStatus } from "@/app/(account)/admin/actions";
import { REJECT_REASONS } from "@/lib/validation/tutor";

/** Approve / reject / suspend / restore buttons. Plain forms posting to Server Actions. */
export function TutorActions({
  id,
  status,
  needsRecheck,
  back,
}: {
  id: string;
  status: string;
  needsRecheck: boolean;
  back: string;
}) {
  const hidden = (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
    </>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {status !== "live" && (
          <form action={setTutorStatus}>
            {hidden}
            <input type="hidden" name="status" value="live" />
            <Button type="submit" size="sm">
              {status === "suspended" ? "Restore" : "Approve"}
            </Button>
          </form>
        )}
        {status === "live" && (
          <form action={setTutorStatus}>
            {hidden}
            <input type="hidden" name="status" value="suspended" />
            <input type="hidden" name="reason" value="Hidden by an admin while we review it." />
            <Button type="submit" size="sm" variant="destructive">
              Suspend
            </Button>
          </form>
        )}
        {needsRecheck && status === "live" && (
          <form action={clearRecheck}>
            {hidden}
            <Button type="submit" size="sm" variant="outline">
              Edits look fine
            </Button>
          </form>
        )}
      </div>
      {status !== "rejected" && (
        <form action={setTutorStatus} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          {hidden}
          <input type="hidden" name="status" value="rejected" />
          <Field label="Reject with reason" className="flex-1">
            <Select name="reason" defaultValue="">
              <option value="">Choose a reason</option>
              {REJECT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Note (optional)" className="flex-1">
            <TextInput name="note" maxLength={300} />
          </Field>
          <Button type="submit" size="lg" variant="destructive" className="h-10">
            Reject
          </Button>
        </form>
      )}
    </div>
  );
}
