import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Field, FormMessage, TextArea, TextInput } from "@/components/forms/fields";
import { PublicFormErrors } from "@/components/forms/public-form-errors";
import { Honeypot, Turnstile } from "@/components/forms/turnstile";
import { Button } from "@/components/ui/button";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { tutorMessagePath, tutorPath } from "@/lib/routes";
import { SPAM_MESSAGES } from "@/lib/spam";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import { isDatabaseConfigured } from "@/lib/db/env";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { sendEnquiry } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  ...SPAM_MESSAGES,
  parentName: "Enter your name (no links).",
  contactPhone: "Give a Sri Lankan phone number or an email so the tutor can reply.",
  contactEmail: "Enter a valid email address.",
  studentLevel: "Keep the grade or exam short.",
  message: "Write a message of 10 to 1,500 characters, without links.",
};

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/tutor/[slug]/message">): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  return {
    title: tutor ? `Send a message to ${tutor.displayName}` : "Tutor not found",
    alternates: { canonical: tutorMessagePath(slug) },
    robots: { index: false, follow: true },
  };
}

/** Plain HTML form posting to a Server Action: no client JavaScript unless Turnstile is on. */
export default async function MessagePage({
  params,
  searchParams,
}: PageProps<"/tutor/[slug]/message">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: tutor.displayName, path: tutorPath(tutor.slug) },
          { name: "Send a message", path: tutorMessagePath(tutor.slug) },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Send a message to {tutor.displayName}</h1>
      <p className="text-muted-foreground">
        Ask about classes, fees or free places. {tutor.displayName} gets your message and contact
        details and replies by phone, WhatsApp or email.
      </p>
      {!isDatabaseConfigured && (
        <FormMessage tone="info">Demo mode: messages are not delivered.</FormMessage>
      )}
      <Suspense>
        <PublicFormErrors searchParams={searchParams} messages={ERROR_MESSAGES} />
      </Suspense>
      <form
        action={sendEnquiry}
        aria-label="Message the tutor"
        className={cn(GLASS_CARD, "relative flex flex-col gap-4 p-5")}
      >
        <input type="hidden" name="slug" value={tutor.slug} />
        <Honeypot />
        <Field label="Your name">
          <TextInput name="parentName" required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Phone or WhatsApp">
          <TextInput
            name="contactPhone"
            type="tel"
            inputMode="tel"
            maxLength={20}
            autoComplete="tel"
            placeholder="077 123 4567"
          />
        </Field>
        <Field label="Message">
          <TextArea
            name="message"
            required
            minLength={10}
            maxLength={1500}
            rows={5}
            defaultValue={`Hello ${tutor.displayName}, I would like to ask about your classes.`}
          />
        </Field>
        <details className="rounded-lg border px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium">
            No phone number, or want to add the grade?
          </summary>
          <div className="grid gap-4 pt-3 pb-1 sm:grid-cols-2">
            <Field label="Email" hint="Use this instead of a phone number.">
              <TextInput name="contactEmail" type="email" maxLength={200} autoComplete="email" />
            </Field>
            <Field label="Student's grade or exam">
              <TextInput name="studentLevel" maxLength={80} placeholder="e.g. Grade 10, 2027 A/L" />
            </Field>
          </div>
        </details>
        <Turnstile />
        <Button type="submit" size="lg" className="h-11 w-full sm:w-fit sm:px-6">
          Send message
        </Button>
        <p className="text-xs text-muted-foreground">
          We only pass your message to this tutor. Do not send bank or card details.
        </p>
      </form>
    </div>
  );
}
