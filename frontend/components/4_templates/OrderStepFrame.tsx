"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { SubPageTemplate } from "./SubPageTemplate";

const STEPS = ["Acara", "Vendor", "Katalog", "Detail acara", "Checkout"];

export function OrderStepFrame({
  step,
  title,
  subtitle,
  fallbackHref,
  children,
}: {
  step: number;
  title: string;
  subtitle: string;
  fallbackHref: string;
  children: ReactNode;
}) {
  const currentStepLabel = STEPS[step - 1] ?? "Pemesanan";

  return (
    <SubPageTemplate title={title} subtitle={subtitle} fallbackHref={fallbackHref}>
      <div className="mx-auto min-w-0 max-w-4xl space-y-4 sm:space-y-5">
        <p className="text-xs font-medium text-on-surface-muted sm:hidden">
          Langkah {step} dari {STEPS.length}
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="text-primary">{currentStepLabel}</span>
        </p>
        <ol
          aria-label="Tahapan pemesanan"
          className="grid grid-cols-5 gap-1 rounded-2xl border border-outline bg-white p-2 sm:gap-2 sm:p-4"
        >
          {STEPS.map((label, index) => {
            const stepNumber = index + 1;
            const isCurrent = stepNumber === step;
            const isComplete = stepNumber < step;
            return (
              <li
                key={label}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Langkah ${stepNumber}: ${label}${isCurrent ? ", saat ini" : ""}`}
                className="flex min-w-0 flex-col items-center gap-2 text-center"
              >
                <span
                  className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold sm:size-8 ${
                    isCurrent || isComplete
                      ? "bg-primary text-white"
                      : "bg-surface-high text-on-surface-muted"
                  }`}
                >
                  {isComplete ? <Check size={15} aria-hidden="true" /> : stepNumber}
                </span>
                <span
                  className={`hidden text-xs leading-tight sm:block ${
                    isCurrent ? "font-semibold text-primary" : "text-on-surface-muted"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
        {children}
      </div>
    </SubPageTemplate>
  );
}
