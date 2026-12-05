import Image from "next/image";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

type TutorAvatarProps = {
  name: string;
  photoUrl: string | null;
  size: number;
  className?: string;
  priority?: boolean;
};

/** Tutor photo, or their initials when no photo was uploaded. */
export function TutorAvatar({
  name,
  photoUrl,
  size,
  className,
  priority = false,
}: TutorAvatarProps) {
  const sizeStyle = { width: size, height: size };

  if (photoUrl) {
    return (
      <Image
        src={photoUrl}
        alt={`Photo of ${name}`}
        width={size}
        height={size}
        priority={priority}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <div
      style={sizeStyle}
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground",
        size >= 80 ? "text-2xl" : "text-base",
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
