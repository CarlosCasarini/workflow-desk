"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { NativeSelect } from "@/components/form/field";

import { updateTaskStatusAction } from "../actions";
import { TASK_STATUSES, TASK_STATUS_LABELS, type TaskStatus } from "../schema";

type TaskStatusSelectProps = { id: string; title: string; status: TaskStatus };

/** Saves as soon as an option is chosen. If saving fails, the old status comes back. */
export function TaskStatusSelect({ id, title, status }: TaskStatusSelectProps) {
  const [pending, startTransition] = useTransition();
  const [shownStatus, setShownStatus] = useOptimistic(status);

  function changeStatus(next: TaskStatus) {
    // Not `disabled` while saving: that would take the keyboard focus away.
    if (pending) return;
    startTransition(async () => {
      setShownStatus(next);
      const { error } = await updateTaskStatusAction(id, next);
      if (error) toast.error(error);
      else toast.success(`Task marked as "${TASK_STATUS_LABELS[next]}"`);
    });
  }

  return (
    <NativeSelect
      aria-label={`Status of ${title}`}
      value={shownStatus}
      aria-busy={pending}
      onChange={(event) => changeStatus(event.target.value as TaskStatus)}
      className="h-9 w-auto"
    >
      {TASK_STATUSES.map((option) => (
        <option key={option} value={option}>
          {TASK_STATUS_LABELS[option]}
        </option>
      ))}
    </NativeSelect>
  );
}
