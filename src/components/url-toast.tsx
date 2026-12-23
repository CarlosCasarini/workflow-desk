"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Shows a message requested by `?toast=`, then removes it so a reload does not repeat it. */
export function UrlToast({ message }: { message: string }) {
  const router = useRouter();

  useEffect(() => {
    // The id stops React's development double effect from showing it twice.
    toast.success(message, { id: message });

    const url = new URL(window.location.href);
    url.searchParams.delete("toast");
    router.replace(url.pathname + url.search, { scroll: false });
  }, [message, router]);

  return null;
}
