/**
 * Getting a parent's message to the tutor.
 *
 * A tutor reads messages in the dashboard inbox and, when Resend is set up,
 * gets an email. A tutor whose account has no email (a profile an admin added
 * for them, which cannot sign in) sees neither, so those messages wait in the
 * admin inbox for an admin to forward on WhatsApp.
 */

export type ForwardableEnquiry = {
  parentName: string;
  contactPhone: string;
  contactEmail: string;
  studentLevel: string;
  message: string;
};

/** True when the tutor can sign in and read the dashboard inbox. */
export function tutorCanReadInbox(accountEmail: string | null | undefined): boolean {
  return (accountEmail ?? "").trim() !== "";
}

/** The number to forward a message to: WhatsApp first, then the public phone. */
export function tutorForwardNumber(
  whatsapp: string | null | undefined,
  phonePublic: string | null | undefined,
): string {
  return (whatsapp ?? "").trim() || (phonePublic ?? "").trim();
}

/** WhatsApp text an admin sends to the tutor, with the whole message and the parent's contact. */
export function forwardText(
  tutorName: string,
  siteName: string,
  input: ForwardableEnquiry,
): string {
  const lines = [
    `Hi ${tutorName}, a parent sent you a message on ${siteName}:`,
    "",
    input.message,
    "",
    `From: ${input.parentName}`,
  ];
  if (input.studentLevel) lines.push(`Grade / exam: ${input.studentLevel}`);
  if (input.contactPhone) lines.push(`Phone: ${input.contactPhone}`);
  if (input.contactEmail) lines.push(`Email: ${input.contactEmail}`);
  lines.push("", "Please reply to them directly.");
  return lines.join("\n");
}

/** WhatsApp text a parent can send the tutor after sending the form, for a faster reply. */
export function parentNudgeText(tutorName: string, siteName: string): string {
  return `Hi ${tutorName}, I just sent you a message on ${siteName} about your classes.`;
}
