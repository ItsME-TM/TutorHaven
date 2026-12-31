import { MessageCircle, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Tutor } from "@/lib/data/types";
import { formatPhone, telHref, whatsappHref } from "@/lib/format";
import { site } from "@/lib/site";
import { trackUrl } from "@/lib/tracking";
import { cn } from "@/lib/utils";

// WhatsApp's own brand green, used only on the WhatsApp button.
const WHATSAPP_BUTTON_CLASSES = "bg-[#25D366] text-black hover:bg-[#25D366]/85";

function whatsappMessage(tutor: Tutor): string {
  return `Hi ${tutor.displayName}, I found your profile on ${site.name} and would like to ask about your classes.`;
}

function ContactLinks({ tutor, className }: { tutor: Tutor; className?: string }) {
  return (
    <div className={cn("flex gap-2", className)}>
      <a
        href={telHref(tutor.phonePublic)}
        ping={trackUrl(tutor.slug, "call")}
        className={cn(buttonVariants({ size: "lg" }), "h-11 flex-1 px-4 sm:flex-none")}
      >
        <Phone aria-hidden />
        Call {formatPhone(tutor.phonePublic)}
      </a>
      {tutor.whatsapp && (
        <a
          href={whatsappHref(tutor.whatsapp, whatsappMessage(tutor))}
          ping={trackUrl(tutor.slug, "whatsapp")}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ size: "lg" }),
            WHATSAPP_BUTTON_CLASSES,
            "h-11 flex-1 px-4 sm:flex-none",
          )}
        >
          <MessageCircle aria-hidden />
          WhatsApp
        </a>
      )}
    </div>
  );
}

/**
 * Call / WhatsApp buttons: under the tutor's name on wider screens. On phones
 * they stay at the bottom of the screen instead, always one tap away. No client JavaScript:
 * taps are counted with the <a ping> attribute (lib/tracking.ts).
 */
export function ContactButtons({ tutor }: { tutor: Tutor }) {
  return (
    <>
      <ContactLinks tutor={tutor} className="mt-2 max-md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        <ContactLinks tutor={tutor} />
      </div>
    </>
  );
}

/**
 * Small Call / WhatsApp buttons for tutor cards, so a parent can contact a tutor
 * straight from a list. They sit above the card's own link (z-1).
 */
export function CardContactButtons({ tutor }: { tutor: Tutor }) {
  if (!tutor.phonePublic && !tutor.whatsapp) {
    return null;
  }
  return (
    <div className="relative z-1 mt-auto flex gap-2 pt-2">
      {tutor.phonePublic && (
        <a
          href={telHref(tutor.phonePublic)}
          ping={trackUrl(tutor.slug, "call", "listing")}
          aria-label={`Call ${tutor.displayName}`}
          className={cn(buttonVariants({ variant: "outline" }), "h-10 flex-1")}
        >
          <Phone aria-hidden />
          Call
        </a>
      )}
      {tutor.whatsapp && (
        <a
          href={whatsappHref(tutor.whatsapp, whatsappMessage(tutor))}
          ping={trackUrl(tutor.slug, "whatsapp", "listing")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${tutor.displayName}`}
          className={cn(buttonVariants(), WHATSAPP_BUTTON_CLASSES, "h-10 flex-1")}
        >
          <MessageCircle aria-hidden />
          WhatsApp
        </a>
      )}
    </div>
  );
}
