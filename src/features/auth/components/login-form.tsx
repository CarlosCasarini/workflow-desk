"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFocusFirstInvalid } from "@/hooks/use-focus-first-invalid";

import { signIn } from "../actions";
import type { AuthFormState } from "../schema";

type LoginFormProps = {
  /** An error to show before the form is sent. */
  initialError?: string;
  /** Neutral information, hidden once the form shows an error. */
  notice?: string;
};

export function LoginForm({ initialError, notice }: LoginFormProps) {
  const initialState: AuthFormState = { error: initialError };
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const formRef = useFocusFirstInvalid(state.fieldErrors);

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Sign in to WorkFlow Desk</CardTitle>
        <CardDescription>Manage your clients, projects and tasks.</CardDescription>
      </CardHeader>
      <form ref={formRef} action={formAction} noValidate>
        <CardContent className="grid gap-4">
          {notice && !state.error && (
            <p role="status" className="text-sm text-muted-foreground">
              {notice}
            </p>
          )}
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Field
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            defaultValue={state.values?.email}
            errors={state.fieldErrors?.email}
            required
          />
          <Field
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            errors={state.fieldErrors?.password}
            required
          />
        </CardContent>
        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in..." : "Sign in"}
          </Button>
          <p className="text-sm text-muted-foreground">
            No account yet?{" "}
            <Link href="/signup" className="underline underline-offset-4">
              Create one
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
