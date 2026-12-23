"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { signInToDemo } from "../actions";

export function DemoButton() {
  const [state, formAction, pending] = useActionState(signInToDemo, {});

  return (
    <form action={formAction} className="grid gap-2">
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Opening the demo..." : "Try the demo"}
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
