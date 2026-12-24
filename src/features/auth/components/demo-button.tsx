"use client";

import { cn } from "cn";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { startDemo } from "../actions";

/** `large`: the main action of the home page. */
export function DemoButton({ large = false }: { large?: boolean }) {
  const [state, formAction, pending] = useActionState(startDemo, {});

  return (
    <form action={formAction} className="grid gap-2">
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className={cn(large && "h-12 px-6 text-base font-semibold")}
      >
        {pending ? "Opening the demo..." : "Try the demo"}
      </Button>
      {state.error && (
        <p role="alert" className={cn("text-sm", large ? "font-semibold" : "text-destructive")}>
          {state.error}
        </p>
      )}
    </form>
  );
}
