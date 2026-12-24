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

import { signUp } from "../actions";
import type { AuthFormState } from "../schema";
import { DemoButton } from "./demo-button";

const initialState: AuthFormState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);
  const formRef = useFocusFirstInvalid(state.fieldErrors);

  if (state.message) {
    return (
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Almost there</CardTitle>
          <CardDescription>{state.message}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Create your workspace</CardTitle>
        <CardDescription>Start organizing your clients and projects.</CardDescription>
      </CardHeader>
      {/* Outside the form, because the demo button is a form of its own. */}
      {state.signUpClosed && (
        <CardContent className="grid gap-3">
          <p role="alert" className="text-sm">
            {state.error}
          </p>
          <DemoButton />
        </CardContent>
      )}
      <form ref={formRef} action={formAction} noValidate>
        <CardContent className="grid gap-4">
          {state.error && !state.signUpClosed && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Field
            name="fullName"
            label="Your name"
            autoComplete="name"
            defaultValue={state.values?.fullName}
            errors={state.fieldErrors?.fullName}
            required
          />
          <Field
            name="organizationName"
            label="Company name"
            autoComplete="organization"
            defaultValue={state.values?.organizationName}
            errors={state.fieldErrors?.organizationName}
            required
          />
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
            autoComplete="new-password"
            errors={state.fieldErrors?.password}
            required
          />
        </CardContent>
        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating account..." : "Create account"}
          </Button>
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
