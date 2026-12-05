import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { site } from "@/lib/site";

const PATH = "/about";

export const metadata: Metadata = {
  title: "About",
  description: `${site.name} helps students and parents across Sri Lanka find local and online tuition classes.`,
  alternates: { canonical: PATH },
};

export default function AboutPage() {
  return (
    <ContentPage
      title={`About ${site.name}`}
      path={PATH}
      intro="A simple way for parents and students to find good tuition classes, and for tutors to be found."
    >
      <p>
        Many of Sri Lanka&apos;s best teachers run small classes with no website. Parents find them
        through banners, Facebook posts and word of mouth. {site.name} gives every tutor a clear
        profile page that shows up on Google, and puts their class on a map of Sri Lanka, so a
        parent can find a class near home in a couple of taps.
      </p>
      <h2>How we keep listings useful</h2>
      <ul>
        <li>Every profile is checked by a person before it goes live.</li>
        <li>Parents contact tutors directly. We never take a commission.</li>
        <li>The map shows a tutor&apos;s town, never a home address.</li>
        <li>Anyone can report a profile from its page, and we act on reports quickly.</li>
      </ul>
      <p>
        {site.name} lists tutors but does not employ them or assess their teaching. Please meet a
        tutor and check their class before you pay fees.
      </p>
      <h2>Data and credits</h2>
      <ul>
        <li>
          Map data ©{" "}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, map
          tiles by <a href="https://openfreemap.org/">OpenFreeMap</a>.
        </li>
        <li>
          Town locations from <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0).
        </li>
        <li>
          Province and district boundaries from{" "}
          <a href="https://www.geoboundaries.org/">geoBoundaries</a> (CC BY 4.0).
        </li>
      </ul>
      <p>
        Questions? <Link href="/contact">Contact us</Link>.
      </p>
    </ContentPage>
  );
}
