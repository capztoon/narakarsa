"use client";

import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { ForwardedRef, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { RequiredMarker } from "./RequiredMarker";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  feedback?: ReactNode;
  trailingAction?: ReactNode;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      error,
      feedback,
      trailingAction,
      className,
      rows = 3,
      id,
      required,
      value,
      defaultValue,
      onChange,
      placeholder,
      ...props
    },
    forwardedRef,
  ) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const setTextareaRef = useCallback(
      (element: HTMLTextAreaElement | null) => {
        textareaRef.current = element;
        assignRef(forwardedRef, element);
      },
      [forwardedRef],
    );

    const resizeTextarea = useCallback(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      textarea.style.height = "auto";
      const currentValue = textarea.value;
      if (!currentValue && textarea.placeholder) {
        textarea.value = textarea.placeholder;
      }
      const styles = window.getComputedStyle(textarea);
      const borderHeight =
        Number.parseFloat(styles.borderTopWidth) + Number.parseFloat(styles.borderBottomWidth);
      const height = textarea.scrollHeight + borderHeight;
      textarea.value = currentValue;
      textarea.style.height = `${height}px`;
    }, []);

    useLayoutEffect(() => {
      resizeTextarea();
    });

    useEffect(() => {
      const textarea = textareaRef.current;
      if (!textarea || typeof ResizeObserver === "undefined") return;

      let previousWidth = textarea.clientWidth;
      const observer = new ResizeObserver(() => {
        if (textarea.clientWidth !== previousWidth) {
          previousWidth = textarea.clientWidth;
          resizeTextarea();
        }
      });

      observer.observe(textarea);
      return () => observer.disconnect();
    }, [resizeTextarea]);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={id} className="block px-1 text-xs font-medium text-on-surface-muted">
            {label}
            {required && <RequiredMarker />}
          </label>
        )}
        <div className="relative">
          <textarea
            ref={setTextareaRef}
            id={id}
            rows={rows}
            required={required}
            className={cn(
              "w-full resize-none overflow-hidden rounded-xl border border-outline-strong/50 bg-white px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-muted/70 focus:border-2 focus:border-primary focus:outline-none",
              error ? "border-danger focus:border-danger" : "",
              className
            )}
            value={value}
            defaultValue={defaultValue}
            placeholder={placeholder}
            onChange={(event) => {
              onChange?.(event);
              resizeTextarea();
            }}
            {...props}
          />
          {trailingAction && (
            <div className="absolute right-2 top-2">{trailingAction}</div>
          )}
        </div>
        {error && <p className="px-1 text-xs text-danger">{error}</p>}
        {feedback && <div className="px-1">{feedback}</div>}
      </div>
    );
  },
);

function assignRef<T>(ref: ForwardedRef<T>, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}