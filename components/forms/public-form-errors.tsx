import { FormMessage } from "@/components/forms/fields";

/**
 * Error notice for the no-JavaScript public forms. The Server Action redirects
 * back with ?invalid=field1,field2 (field names only, never free text), and
 * this shows the matching friendly messages. Render it inside <Suspense>.
 */
export async function PublicFormErrors({
  searchParams,
  messages,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  messages: Record<string, string>;
}) {
  const params = await searchParams;
  const raw = typeof params.invalid === "string" ? params.invalid : "";
  if (!raw) {
    return null;
  }
  const lines = Array.from(
    new Set(raw.split(",").map((field) => messages[field] ?? messages.default)),
  ).filter(Boolean);
  return (
    <FormMessage>
      {lines.length === 1 ? (
        lines[0]
      ) : (
        <ul className="list-disc pl-4">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </FormMessage>
  );
}
