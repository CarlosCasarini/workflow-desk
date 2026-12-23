import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type BaseProps = {
  name: string;
  label: string;
  errors?: string[];
};

/** Label + control + validation message. */
function FieldShell({ name, label, errors, children }: BaseProps & { children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {errors?.length ? (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}

/** Ties the control to its label and error message for assistive technology. */
function controlProps(name: string, errors?: string[]) {
  const hasError = Boolean(errors?.length);
  return {
    id: name,
    name,
    "aria-invalid": hasError,
    "aria-describedby": hasError ? `${name}-error` : undefined,
  };
}

export function Field({
  name,
  label,
  errors,
  ...props
}: BaseProps & React.ComponentProps<typeof Input>) {
  return (
    <FieldShell name={name} label={label} errors={errors}>
      <Input {...controlProps(name, errors)} {...props} />
    </FieldShell>
  );
}

export function TextareaField({
  name,
  label,
  errors,
  ...props
}: BaseProps & React.ComponentProps<typeof Textarea>) {
  return (
    <FieldShell name={name} label={label} errors={errors}>
      <Textarea {...controlProps(name, errors)} {...props} />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  errors,
  ...props
}: BaseProps & React.ComponentProps<"select">) {
  return (
    <FieldShell name={name} label={label} errors={errors}>
      <NativeSelect {...controlProps(name, errors)} {...props} />
    </FieldShell>
  );
}

/** Browser <select> styled like Input. It works in plain forms without extra JavaScript. */
export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}
