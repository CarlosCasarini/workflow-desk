"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

import { confirmEmail } from "../actions";

export function ConfirmEmailForm({ tokenHash }: { tokenHash: string }) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Confirm your email</CardTitle>
        <CardDescription>One click and your WorkFlow Desk account is ready.</CardDescription>
      </CardHeader>
      <form action={confirmEmail}>
        <input type="hidden" name="token_hash" value={tokenHash} />
        <input type="hidden" name="type" value="email" />
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Confirming..." : "Confirm my email"}
    </Button>
  );
}
