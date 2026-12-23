import "server-only";
import { site } from "@/lib/site";

/**
 * Optional transactional email through Resend (https://resend.com).
 * Does nothing unless RESEND_API_KEY and EMAIL_FROM are set, so the app works
 * without it; admins can still message tutors by WhatsApp.
 */
export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  replyTo?: string,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || !to) {
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${site.name} <${from}>`,
        to,
        subject,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!response.ok) {
      console.error("Email failed", response.status, await response.text());
    }
  } catch (error) {
    console.error("Email failed", error);
  }
}

export function approvalEmail(name: string, profileUrl: string) {
  return {
    subject: `Your ${site.name} profile is live`,
    text: `Hi ${name},\n\nGood news: your profile is now live at ${profileUrl}\n\nShare the link and your QR code (in your dashboard) on WhatsApp, Facebook and your class banners so parents can find you.\n\n${site.name}\n${site.url}`,
  };
}

export function rejectionEmail(name: string, reason: string) {
  return {
    subject: `Your ${site.name} profile needs a few changes`,
    text: `Hi ${name},\n\nThanks for creating a profile. Before it can go live, please fix this:\n\n${reason}\n\nSign in at ${site.url}/dashboard, make the changes, and send it for review again.\n\n${site.name}`,
  };
}

export type EnquiryEmailInput = {
  tutorName: string;
  parentName: string;
  contactPhone: string;
  contactEmail: string;
  studentLevel: string;
  message: string;
};

export function enquiryEmail(input: EnquiryEmailInput) {
  const contact = [input.contactPhone, input.contactEmail].filter(Boolean).join(" / ");
  const level = input.studentLevel ? `Grade / exam: ${input.studentLevel}\n` : "";
  return {
    subject: `New class enquiry from ${input.parentName}`,
    text: `Hi ${input.tutorName},\n\n${input.parentName} sent you a message on ${site.name}:\n\n${input.message}\n\n${level}Reply to: ${contact}\n\nSee all your messages at ${site.url}/dashboard/enquiries\n\n${site.name}`,
  };
}

/**
 * Sent to the site's contact email when the tutor has no account email to
 * receive messages (a profile an admin added for them), so an admin can
 * forward it on WhatsApp.
 */
export function forwardRequestEmail(input: EnquiryEmailInput) {
  const contact = [input.contactPhone, input.contactEmail].filter(Boolean).join(" / ");
  const level = input.studentLevel ? `Grade / exam: ${input.studentLevel}\n` : "";
  return {
    subject: `Forward to ${input.tutorName}: message from ${input.parentName}`,
    text: `${input.parentName} sent ${input.tutorName} a message on ${site.name}, but ${input.tutorName} has no account email, so they will not see it unless you forward it.\n\n${input.message}\n\n${level}Reply to: ${contact}\n\nForward it on WhatsApp from ${site.url}/admin/messages\n\n${site.name}`,
  };
}

export function verificationEmail(name: string, approved: boolean, note: string) {
  if (approved) {
    return {
      subject: `Your ${site.name} profile is now verified`,
      text: `Hi ${name},\n\nWe checked your document and added the Verified badge to your profile. Parents see it on your profile and in search results.\n\n${site.name}\n${site.url}`,
    };
  }
  return {
    subject: `We could not verify your ${site.name} document`,
    text: `Hi ${name},\n\nWe could not verify the document you sent${note ? `:\n\n${note}` : "."}\n\nYou can upload another one at ${site.url}/dashboard/verification\n\n${site.name}`,
  };
}
