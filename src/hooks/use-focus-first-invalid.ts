import { useEffect, useRef } from "react";

/**
 * After a failed submit, moves focus to the first field with an error, so keyboard and
 * screen reader users land on the problem. Attach the returned ref to the form.
 */
export function useFocusFirstInvalid(fieldErrors: object | undefined) {
  const formRef = useRef<HTMLFormElement>(null);

  // Each submit returns a new fieldErrors object, so this also runs for repeated errors.
  useEffect(() => {
    if (!fieldErrors) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fieldErrors]);

  return formRef;
}
