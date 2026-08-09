"use client";

import { useActionState, useEffect } from "react";
import { Star } from "lucide-react";
import { useRouter } from "next/navigation";

import { toggleLeadFavoriteAction } from "@/lib/actions/lead-actions";

interface FavoriteLeadButtonProps {
  isFavorite: boolean;
  leadCode: string;
}

export function FavoriteLeadButton({ isFavorite, leadCode }: FavoriteLeadButtonProps) {
  const [state, action, pending] = useActionState(toggleLeadFavoriteAction, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [router, state?.success]);

  return (
    <form action={action} onClick={(event) => event.stopPropagation()}>
      <input type="hidden" name="leadCode" value={leadCode} />
      <input type="hidden" name="favorite" value={String(!isFavorite)} />
      <button
        type="submit"
        disabled={pending}
        aria-label={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
        aria-pressed={isFavorite}
        title={state?.error ?? (isFavorite ? "Remove from Favorites" : "Add to Favorites")}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition disabled:cursor-wait disabled:opacity-60 ${
          isFavorite
            ? "border-amber-300 bg-amber-50 text-amber-600 shadow-[0_2px_8px_rgba(217,119,6,0.14)]"
            : "border-[#dbe4ef] bg-white text-[#8a98aa] hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600"
        }`}
      >
        <Star aria-hidden="true" size={16} fill={isFavorite ? "currentColor" : "none"} strokeWidth={1.9} />
      </button>
    </form>
  );
}
