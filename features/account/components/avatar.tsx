import { cn } from "@/lib/utils";
import type { Me } from "@/services/account.service";

/** Google profile picture, or the first letter of the name when there is none (or it fails to load). */
export function Avatar({ user, className }: { user: Pick<Me, "avatar_url" | "full_name" | "email">; className?: string }) {
  const letter = (user.full_name || user.email).trim().charAt(0).toUpperCase();
  return (
    <span
      className={cn(
        "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-sm font-semibold text-white",
        className,
      )}
    >
      {letter}
      {user.avatar_url && (
        // eslint-disable-next-line @next/next/no-img-element -- Google-hosted avatar; hides itself if it fails
        <img
          src={user.avatar_url}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
    </span>
  );
}
