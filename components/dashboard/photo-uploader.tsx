"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Loader2 } from "lucide-react";
import { FormMessage } from "@/components/forms/fields";
import { TutorAvatar } from "@/components/tutor-avatar";
import { Button } from "@/components/ui/button";
import { setPhoto } from "@/app/(account)/dashboard/actions";
import { browserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/env";

const MAX_SIDE = 800;
const QUALITY = 0.82;

/** Resizes to at most 800 px and converts to WebP in the browser (about 60 KB). */
async function resizeToWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("This browser cannot convert images."))),
      "image/webp",
      QUALITY,
    ),
  );
}

/** The one direct client write allowed (CLAUDE.md): the tutor's own photo. */
export function PhotoUploader({
  tutorId,
  name,
  photoUrl,
}: {
  tutorId: string;
  name: string;
  photoUrl: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(photoUrl);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage(null);
    if (!file.type.startsWith("image/")) {
      setError("Choose a photo (JPG, PNG or WebP).");
      return;
    }
    startTransition(async () => {
      try {
        const blob = await resizeToWebp(file);
        const path = `tutors/${tutorId}/avatar-${Date.now()}.webp`;
        const { error: uploadError } = await browserClient()
          .storage.from(PHOTO_BUCKET)
          .upload(path, blob, { contentType: "image/webp", upsert: false });
        if (uploadError) throw new Error(uploadError.message);
        const result = await setPhoto(path);
        if (result.errors) throw new Error(result.errors[0]);
        setPreview(URL.createObjectURL(blob));
        setMessage(result.message ?? "Photo saved.");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Upload failed.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        {preview?.startsWith("blob:") ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the just-uploaded file
          <img src={preview} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          <TutorAvatar name={name} photoUrl={preview} size={80} />
        )}
        <div className="flex flex-col gap-1">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Camera aria-hidden />}
            {preview ? "Change photo" : "Upload a photo"}
          </Button>
          <span className="text-xs text-muted-foreground">
            A clear, friendly photo of your face. Resized on your phone before upload.
          </span>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
      </div>
      {error && <FormMessage>{error}</FormMessage>}
      {message && <FormMessage tone="success">{message}</FormMessage>}
    </div>
  );
}
