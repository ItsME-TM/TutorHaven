import { SigningIn } from "@/components/signing-in";

/** Shown while the dashboard loads, for example right after signing in. */
export default function DashboardLoading() {
  return <SigningIn title="Opening your dashboard…" detail="This takes a few seconds." />;
}
