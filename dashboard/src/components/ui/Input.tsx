import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  prefix?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export function Input({ label, hint, error, prefix, className, id, ref, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-12 items-center gap-2 rounded-control border bg-surface-2 px-4 transition-colors",
          "focus-within:border-accent focus-within:bg-surface",
          error ? "border-danger" : "border-transparent",
        )}
      >
        {prefix && <span className="text-fg-muted">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
          className="h-full w-full bg-transparent text-[15px] outline-none placeholder:text-fg-muted/70 focus-visible:outline-none"
          {...props}
        />
      </div>
      {(error || hint) && (
        <p id={messageId} className={cn("text-xs", error ? "text-danger" : "text-fg-muted")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
