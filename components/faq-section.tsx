import { JsonLd } from "@/components/json-ld";
import { faqSchema } from "@/lib/seo/json-ld";
import type { Faq } from "@/lib/seo/tutor-content";

/** Visible FAQ (native <details>, no JavaScript) plus FAQPage JSON-LD. */
export function FaqSection({
  faqs,
  heading = "Frequently asked questions",
}: {
  faqs: Faq[];
  heading?: string;
}) {
  if (faqs.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <JsonLd data={faqSchema(faqs)} />
      <h2 className="text-xl font-semibold">{heading}</h2>
      <div className="divide-y rounded-xl border">
        {/* Only the first answer starts open so the list stays short; the closed answers
            are still in the HTML, so Google reads them. */}
        {faqs.map((faq, index) => (
          <details key={faq.question} className="group px-4 py-2.5" open={index === 0}>
            <summary className="cursor-pointer font-medium marker:text-muted-foreground">
              {faq.question}
            </summary>
            <p className="mt-1.5 text-sm text-muted-foreground">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
