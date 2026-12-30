import { CircleAlert, CircleCheck } from "lucide-react";

interface FieldFeedbackProps {
  message: string;
  status: "error" | "success";
}

export function FieldFeedback({ message, status }: FieldFeedbackProps) {
  const Icon = status === "success" ? CircleCheck : CircleAlert;

  return (
    <p
      role="status"
      aria-live="polite"
      className={`flex items-center gap-1.5 rounded-lg bg-transparent px-1 py-0.5 text-xs ${
        status === "success" ? "text-green-700" : "text-danger"
      }`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}
