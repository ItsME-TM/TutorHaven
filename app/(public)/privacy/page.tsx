import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { site } from "@/lib/site";

const PATH = "/privacy";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${site.name} collects, uses and protects personal data.`,
  alternates: { canonical: PATH },
};

// DRAFT: written to follow Sri Lanka's Personal Data Protection Act No. 9 of 2022.
// Have it reviewed by a lawyer before launch.
export default function PrivacyPage() {
  return (
    <ContentPage
      title="Privacy policy"
      path={PATH}
      intro="This policy explains what personal data we hold, why, and the choices you have."
    >
      <h2>Parents and students</h2>
      <p>
        You do not need an account to use {site.name}. We do not ask for your name or phone number.
        When you use &ldquo;Near me&rdquo; on the map, your location stays in your browser and is
        never sent to us or stored. We count page views and taps on Call and WhatsApp buttons
        without identifying you, to show tutors how their profile performs.
      </p>
      <p>
        If you send a tutor a message, we store your name, contact details and message and pass them
        to that tutor only, so they can reply. If you write a review, we show your name, rating and
        review once our team approves it; your phone or email is only seen by our admins to check
        the review is genuine. To stop abuse of these forms we keep a scrambled code made from your
        internet address that changes every day, never the address itself.
      </p>
      <h2>Tutors</h2>
      <ul>
        <li>
          <strong>Shown publicly:</strong> only what you choose to put on your profile, such as your
          name, photo, subjects, towns, fees, phone and WhatsApp number.
        </li>
        <li>
          <strong>Never shown:</strong> your home address and your sign-in email. The map uses your
          town&apos;s centre unless you choose to show a class venue.
        </li>
        <li>
          <strong>Verification documents:</strong> certificates you upload for the Verified badge
          are kept in private storage that only you and our admins can open, and are deleted with
          your account.
        </li>
        <li>
          <strong>Why we hold it:</strong> to publish your profile, to check it is genuine, and to
          contact you about your listing.
        </li>
      </ul>
      <h2>Your rights</h2>
      <p>
        Under the Personal Data Protection Act No. 9 of 2022 you can ask to see, correct or delete
        your data. Tutors can edit or delete their profile at any time from the dashboard, or by
        emailing <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. Deleted profiles
        are removed from the site straight away and from backups within 30 days.
      </p>
      <h2>Service providers</h2>
      <p>
        We use trusted providers to run the site: hosting, a database, email delivery, map tiles and
        error reporting. They process data only to provide their service to us.
      </p>
      <h2>Changes</h2>
      <p>If we change this policy we will update this page and tell tutors by email.</p>
    </ContentPage>
  );
}
