import type { Tutor } from "@/lib/data/types";
import { MEDIUM_LABELS, formatFeeRange, formatList, toInternationalDigits } from "@/lib/format";
import { ratingSummary } from "@/lib/reviews";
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

/** A listing page: CollectionPage whose main entity is the list of tutors. */
export function collectionPageSchema(page: {
  name: string;
  path: string;
  description: string;
  tutors: Tutor[];
}): JsonLdObject {
  const url = absoluteUrl(page.path);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": url,
    url,
    name: page.name,
    description: page.description,
    isPartOf: { "@id": `${site.url}/#website` },
    inLanguage: site.defaultLocale,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.tutors.length,
      itemListElement: page.tutors.map((tutor, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(tutorPath(tutor.slug)),
        name: tutor.displayName,
      })),
    },
  };
}

/**
 * ProfilePage (with the tutor as its Person main entity) + (when the tutor has
 * a named venue) an EducationalOrganization for the class.
 */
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

  // Google's ProfilePage markup: the page is about one person.
  const { "@context": _context, ...personNode } = person;
  const profilePage: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url,
    url,
    isPartOf: { "@id": `${site.url}/#website` },
    ...(tutor.publishedAt ? { dateCreated: tutor.publishedAt } : {}),
    dateModified: tutor.updatedAt,
    mainEntity: personNode,
  };

  const reviewNode = tutorReviewSchema(tutor, url, subjects);
  const venue = tutor.locations.find((item) => item.venueName !== null);
  if (!venue) {
    return reviewNode ? [profilePage, reviewNode] : [profilePage];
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
  return reviewNode ? [profilePage, organization, reviewNode] : [profilePage, organization];
}

/** Maximum reviews written into JSON-LD; the rating covers all of them. */
const JSON_LD_REVIEW_LIMIT = 5;

/**
 * Tuition as a Service with the tutor as provider, carrying the approved
 * reviews (plan: AggregateRating only once real, moderated reviews exist).
 */
function tutorReviewSchema(tutor: Tutor, url: string, subjects: string[]): JsonLdObject | null {
  const summary = ratingSummary(tutor.reviews);
  if (!summary) {
    return null;
  }
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#tuition`,
    name: `${formatList(subjects)} tuition by ${tutor.displayName}`,
    serviceType: "Tuition",
    url,
    provider: { "@id": `${url}#person` },
    areaServed: { "@type": "Country", name: "Sri Lanka" },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: summary.average,
      reviewCount: summary.count,
      bestRating: 5,
      worstRating: 1,
    },
    review: tutor.reviews.slice(0, JSON_LD_REVIEW_LIMIT).map((review) => ({
      "@type": "Review",
      author: { "@type": "Person", name: review.reviewerName },
      datePublished: review.createdAt.slice(0, 10),
      reviewBody: review.body,
      reviewRating: {
        "@type": "Rating",
        ratingValue: review.rating,
        bestRating: 5,
        worstRating: 1,
      },
    })),
  };
}

/** Logo used in Organization markup (app/icon.svg). */
export const LOGO_PATH = "/icon.svg";

export function websiteSchema(): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      url: site.url,
      inLanguage: site.defaultLocale,
      publisher: { "@id": `${site.url}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${site.url}${searchPath("")}{search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      url: site.url,
      logo: absoluteUrl(LOGO_PATH),
      email: site.contactEmail,
      areaServed: { "@type": "Country", name: "Sri Lanka" },
    },
  ];
}

/** A guide article, published by the site itself. */
export function articleSchema(article: {
  title: string;
  description: string;
  path: string;
  published: string;
  updated: string;
}): JsonLdObject {
  const url = absoluteUrl(article.path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: url,
    datePublished: article.published,
    dateModified: article.updated,
    inLanguage: site.defaultLocale,
    author: { "@type": "Organization", "@id": `${site.url}/#organization`, name: site.name },
    publisher: {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      logo: { "@type": "ImageObject", url: absoluteUrl(LOGO_PATH) },
    },
  };
}
