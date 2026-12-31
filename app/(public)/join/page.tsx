import type { Metadata } from "next";
import Link from "next/link";
import { isDatabaseConfigured } from "@/lib/db/env";
import { BarChart3, MapPin, QrCode, Search } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FaqSection } from "@/components/faq-section";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { GLASS_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const PATH = "/join";

export const metadata: Metadata = {
  title: "List your tuition class for free",
  description: `Get a free profile on ${site.name} that parents can find on Google and on the Sri Lanka tutor map. One short form to start.`,
  alternates: { canonical: PATH },
};

const BENEFITS = [
  { icon: Search, text: "Your own page that parents can find on Google" },
  { icon: MapPin, text: "A place on the tutor map, never your home address" },
  { icon: QrCode, text: "A link and QR code for banners and WhatsApp" },
  { icon: BarChart3, text: "See how many parents view, call and message you" },
];

const STEPS = [
  "Sign up with Google or your email.",
  "Fill in one short form, then answer three questions about your classes.",
  "We check your profile, usually within a day, and it goes live.",
];

export default function JoinPage() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "For tutors", path: PATH },
        ]}
      />

      <header className="flex flex-col gap-3">
        <span className="w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
          Free during launch
        </span>
        <h1 className="max-w-2xl text-2xl font-bold tracking-tight text-balance md:text-4xl">
          Get more students for your tuition class
        </h1>
        <p className={`max-w-2xl text-muted-foreground md:text-lg ${REVEAL}`}>
          Create a free profile that parents can find on Google and on our Sri Lanka tutor map. They
          contact you directly by phone or WhatsApp, with no commission and no middleman.
        </p>
        <div className={`flex flex-wrap gap-3 ${REVEAL}`} style={revealDelay(1)}>
          {/* With the database connected tutors sign up themselves; otherwise they email us. */}
          {isDatabaseConfigured ? (
            <Link
              href="/login?next=/dashboard"
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}
            >
              Create your free profile
            </Link>
          ) : (
            <a
              href={`mailto:${site.contactEmail}?subject=${encodeURIComponent("I want to list my class")}`}
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}
            >
              Register your interest
            </a>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {isDatabaseConfigured
            ? "Already listed? Sign in with the same Google account or email to edit your profile."
            : "Online sign-up opens soon. Email us now and we will help you set up your profile."}
        </p>
      </header>

      <section id="how-it-works" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="text-2xl font-semibold">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step} className={cn("flex items-center gap-3 p-4", GLASS_CARD)}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
              <p className="text-sm">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={cn("flex flex-col gap-3 p-4", GLASS_CARD)}>
        <h2 className="font-semibold">What you get</h2>
        <ul className="grid gap-3 text-sm sm:grid-cols-2">
          {BENEFITS.map((benefit) => (
            <li key={benefit.text} className="flex items-center gap-3">
              <benefit.icon className="size-5 shrink-0 text-primary" aria-hidden />
              {benefit.text}
            </li>
          ))}
        </ul>
      </section>

      <FaqSection
        faqs={[
          {
            question: `Is ${site.name} really free?`,
            answer:
              "Yes. Every approved tutor gets every feature for free during the launch period. Tutors who join early will keep a thank-you discount if paid plans are added later.",
          },
          {
            question: "Do you take a commission?",
            answer: "No. Parents contact you directly, and you agree fees with them yourself.",
          },
          {
            question: "Will my home address be shown?",
            answer:
              "Never. The map shows your town, not your house. You can choose to show the exact location of a class hall or institute.",
          },
          {
            question: "How long until Google shows my profile?",
            answer:
              "Usually a few weeks for your name, and longer for busy searches. Sharing your profile link on Facebook and WhatsApp helps it appear sooner.",
          },
        ]}
      />
    </div>
  );
}
