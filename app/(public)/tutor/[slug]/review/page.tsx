import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Checkbox, Field, FormMessage, TextArea, TextInput } from "@/components/forms/fields";
import { PublicFormErrors } from "@/components/forms/public-form-errors";
import { Honeypot, Turnstile } from "@/components/forms/turnstile";
import { Button } from "@/components/ui/button";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { REVIEWER_RELATIONS } from "@/lib/data/types";
import { REVIEWER_RELATION_LABELS } from "@/lib/reviews";
import { tutorPath, tutorReviewPath } from "@/lib/routes";
import { SPAM_MESSAGES } from "@/lib/spam";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import { isAdminClientConfigured } from "@/lib/supabase/admin";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { submitReview } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  ...SPAM_MESSAGES,
  reviewerName: "Enter your name (no links).",
  reviewerRelation: "Choose whether you are a student or a parent.",
  rating: "Choose a star rating from 1 to 5.",
  body: "Write 20 to 1,500 characters about the classes, without links or rude words.",
  reviewerContact: "Give a phone number or email. Only our admins see it.",
  confirm: "Tick the box to confirm you studied with this tutor (or your child did).",
};

const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/tutor/[slug]/review">): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  return {
    title: tutor ? `Review ${tutor.displayName}` : "Tutor not found",
    alternates: { canonical: tutorReviewPath(slug) },
    robots: { index: false, follow: true },
  };
}

/** Plain HTML form posting to a Server Action: no client JavaScript unless Turnstile is on. */
export default async function ReviewPage({
  params,
  searchParams,
}: PageProps<"/tutor/[slug]/review">) {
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
          { name: "Write a review", path: tutorReviewPath(tutor.slug) },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Review {tutor.displayName}</h1>
      <p className="text-muted-foreground">
        Help other parents choose a class. Every review is read by our team before it appears on the
        profile. Your phone or email is never shown.
      </p>
      {!isAdminClientConfigured && (
        <FormMessage tone="info">Demo mode: reviews are not saved.</FormMessage>
      )}
      <Suspense>
        <PublicFormErrors searchParams={searchParams} messages={ERROR_MESSAGES} />
      </Suspense>
      <form
        action={submitReview}
        aria-label="Write a review"
        className={cn(GLASS_CARD, "relative flex flex-col gap-4 p-5")}
      >
        <input type="hidden" name="slug" value={tutor.slug} />
        <Honeypot />
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1.5 font-medium">Your rating</legend>
          <div className="flex flex-wrap gap-2">
            {[5, 4, 3, 2, 1].map((stars) => (
              <label
                key={stars}
                className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 has-checked:border-primary has-checked:bg-primary/10"
              >
                <input
                  type="radio"
                  name="rating"
                  value={stars}
                  required
                  className="accent-primary"
                />
                <span aria-hidden className="text-amber-500">
                  {"★".repeat(stars)}
                </span>
                <span>{RATING_LABELS[stars - 1]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1.5 font-medium">I am a</legend>
          <div className="flex gap-4">
            {REVIEWER_RELATIONS.map((relation) => (
              <label key={relation} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="reviewerRelation"
                  value={relation}
                  required
                  className="size-4 accent-primary"
                />
                {REVIEWER_RELATION_LABELS[relation]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Your name" hint="Shown with the review. A first name is fine.">
          <TextInput name="reviewerName" required minLength={2} maxLength={60} />
        </Field>
        <Field label="Your review">
          <TextArea
            name="body"
            required
            minLength={20}
            maxLength={1500}
            rows={5}
            placeholder="How are the classes? What improved? Anything parents should know?"
          />
        </Field>
        <Field
          label="Your phone or email"
          hint="Only our admins see this, to check the review is real."
        >
          <TextInput name="reviewerContact" required minLength={5} maxLength={200} />
        </Field>
        <Checkbox
          name="confirm"
          required
          label={`I studied with ${tutor.displayName}, or my child did, and this review is honest.`}
        />
        <Turnstile />
        <Button type="submit" size="lg" className="h-11 w-full sm:w-fit sm:px-6">
          Send review
        </Button>
      </form>
    </div>
  );
}
