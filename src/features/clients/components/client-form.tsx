"use client";

import { cn } from "cn";
import Link from "next/link";
import { useActionState } from "react";

import { Field, SelectField, TextareaField } from "@/components/form/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useFocusFirstInvalid } from "@/hooks/use-focus-first-invalid";
import type { FormState } from "@/lib/validation";

import { CLIENT_STATUSES, CLIENT_STATUS_LABELS } from "../schema";

type ClientFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** Saved values, when editing. */
  initialValues?: Record<string, string>;
  submitLabel: string;
};

export function ClientForm({ action, initialValues, submitLabel }: ClientFormProps) {
  const [state, formAction, pending] = useActionState(action, { values: initialValues });
  const { values, fieldErrors, error } = state;
  const formRef = useFocusFirstInvalid(fieldErrors);
  const status = values?.status ?? "active";

  return (
    <form ref={formRef} action={formAction} noValidate className="grid max-w-xl gap-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Field
        name="name"
        label="Name"
        defaultValue={values?.name}
        errors={fieldErrors?.name}
        required
      />
      <Field
        name="company"
        label="Company"
        defaultValue={values?.company}
        errors={fieldErrors?.company}
      />
      <Field
        name="email"
        label="Email"
        type="email"
        defaultValue={values?.email}
        errors={fieldErrors?.email}
      />
      <Field
        name="phone"
        label="Phone"
        type="tel"
        defaultValue={values?.phone}
        errors={fieldErrors?.phone}
      />
      <SelectField
        // React resets the form after an action; remounting keeps the submitted option.
        key={status}
        name="status"
        label="Status"
        defaultValue={status}
        errors={fieldErrors?.status}
      >
        {CLIENT_STATUSES.map((option) => (
          <option key={option} value={option}>
            {CLIENT_STATUS_LABELS[option]}
          </option>
        ))}
      </SelectField>
      <TextareaField
        name="notes"
        label="Notes"
        rows={4}
        defaultValue={values?.notes}
        errors={fieldErrors?.notes}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </Button>
        <Link href="/clients" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
