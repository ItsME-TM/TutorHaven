import type { Tutor } from "@/lib/data/types";
import { MEDIUM_LABELS, formatFeeRange, toInternationalDigits } from "@/lib/format";
import { absoluteUrl, searchPath, tutorPath } from "@/lib/routes";
import { site } from "@/lib/site";
import type { Faq } from "./tutor-content";

/** Builders for schema.org JSON-LD. Render the result with <JsonLd data={...} />. */

export type BreadcrumbItem = { name: string; path: string };

type JsonLdObject = Record<string, unknown>;

export function breadcrumbSchema(items: BreadcrumbItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs: Faq[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function tutorListSchema(tutors: Tutor[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: tutors.map((tutor, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(tutorPath(tutor.slug)),
      name: tutor.displayName,
    })),
  };
}

/** Person + (when the tutor has a named venue) an EducationalOrganization for the class. */
export function tutorSchema(tutor: Tutor): JsonLdObject[] {
  const url = absoluteUrl(tutorPath(tutor.slug));
  const sameAs = [tutor.facebookUrl, tutor.youtubeUrl].filter((link) => link !== null);
  const subjects = Array.from(new Set(tutor.subjects.map((item) => item.subject.nameEn)));
  const towns = Array.from(new Set(tutor.locations.map((item) => item.town.nameEn)));

  const person: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${url}#person`,
    name: tutor.displayName,
    url,
    jobTitle: "Tutor",
    description: tutor.headline,
    knowsAbout: subjects,
    knowsLanguage: tutor.mediums.map((medium) => MEDIUM_LABELS[medium]),
    telephone: `+${toInternationalDigits(tutor.phonePublic)}`,
    ...(tutor.photoUrl ? { image: tutor.photoUrl } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  const venue = tutor.locations.find((item) => item.venueName !== null);
  if (!venue) {
    return [person];
  }

  const priceRange = formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr);
  const organization: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: `${venue.venueName} – ${tutor.displayName}`,
    url,
    telephone: person.telephone,
    founder: { "@id": `${url}#person` },
    areaServed: towns,
    address: {
      "@type": "PostalAddress",
      addressLocality: venue.town.nameEn,
      addressRegion: venue.district.nameEn,
      addressCountry: "LK",
      ...(venue.addressLine ? { streetAddress: venue.addressLine } : {}),
    },
    ...(priceRange ? { priceRange } : {}),
  };
  return [person, organization];
}

export function websiteSchema(): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${site.url}${searchPath("")}{search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      email: site.contactEmail,
    },
  ];
}
