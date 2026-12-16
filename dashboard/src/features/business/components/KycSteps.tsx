import { Check } from "lucide-react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { KYC_STEPS, type KycDraft } from "../kyc-rules";

type KycStepsProps = {
  errors: Partial<Record<keyof KycDraft, string>>;
};

export function KycSteps({ errors }: KycStepsProps) {
  const steps = [
    ...KYC_STEPS.map((step) => ({ ...step, done: step.fields.every((field) => !errors[field]) })),
    { title: "Review", hint: "Usually within 1 working day", done: false },
  ];
  return (
    <Card className="lg:sticky lg:top-24">
      <ol className="flex flex-col gap-4">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3">
            <span
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                step.done ? "bg-accent text-on-accent" : "bg-surface-2 text-fg-muted",
              )}
            >
              {step.done ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <div>
              <p className="text-[13px] font-semibold">{step.title}</p>
              <p className="text-xs text-fg-muted">{step.hint}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
