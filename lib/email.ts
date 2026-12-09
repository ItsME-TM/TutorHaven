import "server-only";
import { site } from "@/lib/site";

/**
 * Optional transactional email through Resend (https://resend.com).
 * Does nothing unless RESEND_API_KEY and EMAIL_FROM are set, so the app works
 * without it; admins can still message tutors by WhatsApp.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || !to) {
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `${site.name} <${from}>`, to, subject, text }),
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
