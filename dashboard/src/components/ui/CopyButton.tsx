"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "./Button";

const RESET_AFTER_MS = 2000;

type CopyButtonProps = {
  value: string;
  label?: string;
  variant?: "primary" | "secondary";
};

export function CopyButton({ value, label = "Copy", variant = "secondary" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), RESET_AFTER_MS);
  }

  return (
    <Button
      variant={variant}
      size="sm"
      onClick={copy}
      icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    >
      {copied ? "Copied" : label}
    </Button>
  );
}
