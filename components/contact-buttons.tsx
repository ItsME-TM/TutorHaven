import { MessageCircle, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Tutor } from "@/lib/data/types";
import { formatPhone, telHref, whatsappHref } from "@/lib/format";
import { site } from "@/lib/site";
import { trackUrl } from "@/lib/tracking";
import { cn } from "@/lib/utils";

// WhatsApp's own brand green, used only on the WhatsApp button.
const WHATSAPP_BUTTON_CLASSES = "bg-[#25D366] text-black hover:bg-[#25D366]/85";

function ContactLinks({ tutor, className }: { tutor: Tutor; className?: string }) {
  const message = `Hi ${tutor.displayName}, I found your profile on ${site.name} and would like to ask about your classes.`;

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
          href={whatsappHref(tutor.whatsapp, message)}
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
 * Call / WhatsApp buttons. On phones a copy also sticks to the bottom of the
 * screen so contacting the tutor is always one tap away. No client JavaScript:
 * taps are counted with the <a ping> attribute (lib/tracking.ts).
 */
export function ContactButtons({ tutor }: { tutor: Tutor }) {
  return (
    <>
      <ContactLinks tutor={tutor} className="mt-2" />
      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        <ContactLinks tutor={tutor} />
      </div>
    </>
  );
}
