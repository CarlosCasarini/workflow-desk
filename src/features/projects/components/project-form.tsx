"use client";

import { cn } from "cn";
import Link from "next/link";
import { useActionState } from "react";

import { Field, SelectField, TextareaField } from "@/components/form/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useFocusFirstInvalid } from "@/hooks/use-focus-first-invalid";
import type { FormState } from "@/lib/validation";

import { PROJECT_STATUSES, PROJECT_STATUS_LABELS } from "../schema";

type ProjectFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  clients: { id: string; name: string }[];
  /** Saved values, when editing, or preselected ones. */
  initialValues?: Record<string, string>;
  submitLabel: string;
};

export function ProjectForm({ action, clients, initialValues, submitLabel }: ProjectFormProps) {
  const [state, formAction, pending] = useActionState(action, { values: initialValues });
  const { values, fieldErrors, error } = state;
  const formRef = useFocusFirstInvalid(fieldErrors);
  const clientId = values?.client_id ?? "";
  const status = values?.status ?? "planned";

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
      {/* React resets the form after an action; the keys keep the submitted options. */}
      <SelectField
        key={`client-${clientId}`}
        name="client_id"
        label="Client"
        defaultValue={clientId}
        errors={fieldErrors?.client_id}
        required
      >
        <option value="">Choose a client</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        key={`status-${status}`}
        name="status"
        label="Status"
        defaultValue={status}
        errors={fieldErrors?.status}
      >
        {PROJECT_STATUSES.map((option) => (
          <option key={option} value={option}>
            {PROJECT_STATUS_LABELS[option]}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="start_date"
          label="Start date"
          type="date"
          defaultValue={values?.start_date}
          errors={fieldErrors?.start_date}
        />
        <Field
          name="due_date"
          label="Due date"
          type="date"
          defaultValue={values?.due_date}
          errors={fieldErrors?.due_date}
        />
      </div>
      {/* Not type="number": browsers send an empty value for invalid text, hiding the error. */}
      <Field
        name="budget"
        label="Budget (USD)"
        inputMode="decimal"
        defaultValue={values?.budget}
        errors={fieldErrors?.budget}
      />
      <TextareaField
        name="description"
        label="Description"
        rows={4}
        defaultValue={values?.description}
        errors={fieldErrors?.description}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </Button>
        <Link href="/projects" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
