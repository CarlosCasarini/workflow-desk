"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

// Set by the redirects in the Server Actions. Only these texts can be shown.
const MESSAGES = new Map([
  ["client-created", "Client created"],
  ["client-saved", "Client saved"],
  ["client-deleted", "Client deleted"],
  ["project-created", "Project created"],
  ["project-saved", "Project saved"],
  ["project-deleted", "Project deleted"],
  ["task-created", "Task created"],
  ["task-saved", "Task saved"],
  ["task-deleted", "Task deleted"],
]);

/** Shows the message named by `?toast=`, then removes it so a reload does not repeat it. */
export function UrlToast() {
  const router = useRouter();
  const key = useSearchParams().get("toast");

  useEffect(() => {
    const message = key && MESSAGES.get(key);
    if (!message) return;

    // The id stops React's development double effect from showing it twice.
    toast.success(message, { id: key });

    const url = new URL(window.location.href);
    url.searchParams.delete("toast");
    router.replace(url.pathname + url.search, { scroll: false });
  }, [key, router]);

  return null;
}
