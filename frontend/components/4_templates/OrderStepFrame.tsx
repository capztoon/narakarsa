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
  return (
    <SubPageTemplate title={title} subtitle={subtitle} fallbackHref={fallbackHref}>
      <div className="mx-auto max-w-4xl space-y-5">
        <ol
          aria-label="Tahapan pemesanan"
          className="grid grid-cols-5 gap-1 rounded-2xl border border-outline bg-white p-3 sm:gap-2 sm:p-4"
        >
          {STEPS.map((label, index) => {
            const stepNumber = index + 1;
            const isCurrent = stepNumber === step;
            const isComplete = stepNumber < step;
            return (
              <li
                key={label}
                aria-current={isCurrent ? "step" : undefined}
                className="flex min-w-0 flex-col items-center gap-2 text-center"
              >
                <span
                  className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold ${
                    isCurrent || isComplete
                      ? "bg-primary text-white"
                      : "bg-surface-high text-on-surface-muted"
                  }`}
                >
                  {isComplete ? <Check size={15} aria-hidden="true" /> : stepNumber}
                </span>
                <span
                  className={`text-[10px] leading-tight sm:text-xs ${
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
