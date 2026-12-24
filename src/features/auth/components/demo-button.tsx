"use client";

import { cn } from "cn";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { startDemo } from "../actions";

/** `onColor`: a white button, for blue backgrounds. */
export function DemoButton({ onColor = false }: { onColor?: boolean }) {
  const [state, formAction, pending] = useActionState(startDemo, {});

  return (
    <form action={formAction} className="grid gap-2">
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className={cn(
          onColor &&
            "h-12 bg-white px-6 text-base font-semibold text-primary hover:bg-white/90 focus-visible:ring-white/60",
        )}
      >
        {pending ? "Opening the demo..." : "Try the demo"}
      </Button>
      {state.error && (
        <p role="alert" className={cn("text-sm", onColor ? "font-semibold" : "text-destructive")}>
          {state.error}
        </p>
      )}
    </form>
  );
}
