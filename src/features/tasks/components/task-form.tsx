"use client";

import { cn } from "cn";
import Link from "next/link";
import { useActionState } from "react";

import { Field, SelectField, TextareaField } from "@/components/form/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useFocusFirstInvalid } from "@/hooks/use-focus-first-invalid";
import type { FormState } from "@/lib/validation";

import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from "../schema";

type TaskFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  projects: { id: string; label: string }[];
  members: { id: string; name: string }[];
  /** Saved values, when editing, or preselected ones. */
  initialValues?: Record<string, string>;
  submitLabel: string;
};

export function TaskForm({
  action,
  projects,
  members,
  initialValues,
  submitLabel,
}: TaskFormProps) {
  const [state, formAction, pending] = useActionState(action, { values: initialValues });
  const { values, fieldErrors, error } = state;
  const formRef = useFocusFirstInvalid(fieldErrors);
  const projectId = values?.project_id ?? "";
  const assigneeId = values?.assignee_id ?? "";
  const status = values?.status ?? "todo";
  const priority = values?.priority ?? "medium";

  return (
    <form ref={formRef} action={formAction} noValidate className="grid max-w-xl gap-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Field
        name="title"
        label="Title"
        defaultValue={values?.title}
        errors={fieldErrors?.title}
        required
      />
      {/* React resets the form after an action; the keys keep the submitted options. */}
      <SelectField
        key={`project-${projectId}`}
        name="project_id"
        label="Project"
        defaultValue={projectId}
        errors={fieldErrors?.project_id}
        required
      >
        <option value="">Choose a project</option>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.label}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          key={`assignee-${assigneeId}`}
          name="assignee_id"
          label="Assignee"
          defaultValue={assigneeId}
          errors={fieldErrors?.assignee_id}
        >
          <option value="">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </SelectField>
        <Field
          name="due_date"
          label="Due date"
          type="date"
          defaultValue={values?.due_date}
          errors={fieldErrors?.due_date}
        />
        <SelectField
          key={`priority-${priority}`}
          name="priority"
          label="Priority"
          defaultValue={priority}
          errors={fieldErrors?.priority}
        >
          {TASK_PRIORITIES.map((option) => (
            <option key={option} value={option}>
              {TASK_PRIORITY_LABELS[option]}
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
          {TASK_STATUSES.map((option) => (
            <option key={option} value={option}>
              {TASK_STATUS_LABELS[option]}
            </option>
          ))}
        </SelectField>
      </div>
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
        <Link href="/tasks" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
