"use client";

import { forwardRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MarkdownTextProps {
  children: string;
  className?: string;
}

export const MarkdownText = forwardRef<HTMLDivElement, MarkdownTextProps>(
  function MarkdownText({ children, className }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          "[&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-outline [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-surface [&_p]:my-0 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
          className,
        )}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children: paragraphChildren }) => (
              <p className="whitespace-pre-wrap">{paragraphChildren}</p>
            ),
          }}
        >
          {children}
        </ReactMarkdown>
      </div>
    );
  },
);
