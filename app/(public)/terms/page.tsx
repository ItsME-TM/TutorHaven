import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { site } from "@/lib/site";

const PATH = "/terms";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `The rules for using ${site.name} as a parent, student or tutor.`,
  alternates: { canonical: PATH },
};

// DRAFT: have this reviewed by a lawyer before launch.
export default function TermsPage() {
  return (
    <ContentPage
      title="Terms of use"
      path={PATH}
      intro={`By using ${site.name} you agree to these terms.`}
    >
      <h2>What we are</h2>
      <p>
        {site.name} is a directory. We list tutors and help people contact them. We do not employ
        tutors, run classes, collect class fees or guarantee results. Any arrangement is between the
        tutor and the student or parent.
      </p>
      <h2>Rules for tutors</h2>
      <ul>
        <li>Your profile must be about you, true and up to date.</li>
        <li>Write your own bio. Do not copy text from other tutors or websites.</li>
        <li>
          No promises of guaranteed results, no claims about exam paper leaks, and no other
          people&apos;s contact details.
        </li>
        <li>We may reject, hide or remove a profile that breaks these rules.</li>
      </ul>
      <h2>Rules for everyone</h2>
      <ul>
        <li>Do not copy listings in bulk or use them to send spam.</li>
        <li>Report anything that looks wrong using the link on each profile.</li>
      </ul>
      <h2>Fees</h2>
      <p>
        Listing is free during the launch period. If paid plans are added later, we will explain
        them clearly and nobody will be charged without agreeing first.
      </p>
      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
      </p>
    </ContentPage>
  );
}
