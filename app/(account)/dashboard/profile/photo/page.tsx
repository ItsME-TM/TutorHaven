import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { BioField } from "@/components/dashboard/bio-field";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { PhotoUploader } from "@/components/dashboard/photo-uploader";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { isBackendConfigured } from "@/lib/db/env";
import { photoPublicUrl } from "@/lib/storage-env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveBio } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: photo and bio" };

export default function PhotoPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="photo" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PhotoAndBio />
      </Suspense>
    </div>
  );
}

async function PhotoAndBio() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/photo");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");

  return (
    <>
      <Panel title="Photo">
        <PhotoUploader
          name={tutor.row.display_name}
          photoUrl={photoPublicUrl(tutor.row.photo_path)}
        />
      </Panel>
      <Panel title="Bio">
        <ActionForm action={saveBio} submitLabel="Save">
          <BioField defaultValue={tutor.row.bio} />
        </ActionForm>
      </Panel>
    </>
  );
}
