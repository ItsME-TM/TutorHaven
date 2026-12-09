import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { Field, FormMessage, NotConnected, Select, TextInput } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getDistricts, getSubjects, getTowns } from "@/lib/data";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { addSubject, addTown } from "../actions";

export const metadata: Metadata = { title: "Admin: subjects and towns" };

export default function AdminTaxonomyPage({ searchParams }: PageProps<"/admin/taxonomy">) {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/taxonomy" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <TaxonomyForms searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TaxonomyForms({ searchParams }: Pick<PageProps<"/admin/taxonomy">, "searchParams">) {
  if (!isSupabaseConfigured) return <NotConnected />;
  await requireAdmin();
  const params = await searchParams;
  const [districts, towns, subjects] = await Promise.all([
    getDistricts(),
    getTowns(),
    getSubjects(),
  ]);

  return (
    <>
      {params.added && (
        <FormMessage tone="success">
          Added. Its landing pages appear once a live tutor uses it.
        </FormMessage>
      )}
      {params.error && (
        <FormMessage>
          Could not add that {params.error}. Check every field; the slug must be unique.
        </FormMessage>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Add a subject (${subjects.length} now)`}>
          <form action={addSubject} className="flex flex-col gap-3">
            <Field label="Slug" hint="Becomes the URL, e.g. “sinhala” → /sinhala-tuition">
              <TextInput name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </Field>
            <Field label="Name (English)">
              <TextInput name="nameEn" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sinhala">
                <TextInput name="nameSi" />
              </Field>
              <Field label="Tamil">
                <TextInput name="nameTa" />
              </Field>
            </div>
            <Field label="Category">
              <Select name="category" required defaultValue="mathematics">
                {Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Button type="submit" className="w-fit">
              Add subject
            </Button>
          </form>
        </Panel>
        <Panel title={`Add a town (${towns.length} now)`}>
          <form action={addTown} className="flex flex-col gap-3">
            <Field label="District">
              <Select name="districtId" required defaultValue="">
                <option value="" disabled>
                  Choose
                </option>
                {districts.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.nameEn}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Slug" hint="e.g. “kiribathgoda”">
              <TextInput name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </Field>
            <Field label="Name (English)">
              <TextInput name="nameEn" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sinhala">
                <TextInput name="nameSi" />
              </Field>
              <Field label="Tamil">
                <TextInput name="nameTa" />
              </Field>
              <Field label="Latitude" hint="Town centre, e.g. 6.98">
                <TextInput name="lat" required inputMode="decimal" />
              </Field>
              <Field label="Longitude" hint="e.g. 79.93">
                <TextInput name="lng" required inputMode="decimal" />
              </Field>
            </div>
            <Button type="submit" className="w-fit">
              Add town
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
