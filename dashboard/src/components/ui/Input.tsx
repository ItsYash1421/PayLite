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
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-[13px] font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-11 items-center gap-2 rounded-control border bg-surface px-3.5 transition-[border-color,box-shadow]",
          "focus-within:ring-3 focus-within:ring-accent-soft",
          error ? "border-danger" : "border-line focus-within:border-accent",
        )}
      >
        {prefix && <span className="text-fg-muted">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-fg-muted/70 focus-visible:outline-none"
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
