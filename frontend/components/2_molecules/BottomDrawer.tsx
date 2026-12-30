"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { MoreHorizontal, X } from "lucide-react";
import { Button } from "../1_atoms";
import { cn } from "@/lib/utils";

export type BottomDrawerPhase = "hidden" | "primary" | "full";

interface BottomDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  primaryContent?: ReactNode;
  showPrimaryExpandButton?: boolean;
  className?: string;
  onPhaseChange?: (phase: BottomDrawerPhase) => void;
}

export function BottomDrawer(props: BottomDrawerProps) {
  if (!props.open) return null;
  return <BottomDrawerSession {...props} />;
}

function BottomDrawerSession({
  onClose,
  title,
  children,
  primaryContent,
  showPrimaryExpandButton = false,
  className,
  onPhaseChange,
}: BottomDrawerProps) {
  const [phase, setPhase] = useState<BottomDrawerPhase>("primary");
  const sectionRef = useRef<HTMLElement | null>(null);
  const dragStartY = useRef<number | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [onPhaseChange, phase]);

  useEffect(() => {
    if (phase !== "hidden") return;

    function handleHiddenClick(event: MouseEvent) {
      if (event.target instanceof Node && !sectionRef.current?.contains(event.target)) {
        onClose();
      }
    }

    document.addEventListener("click", handleHiddenClick, true);
    return () => document.removeEventListener("click", handleHiddenClick, true);
  }, [onClose, phase]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setPhase((current) =>
        current === "full" ? "primary" : current === "primary" ? "hidden" : current,
      );
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  function startDrag(event: PointerEvent<HTMLElement>) {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishDrag(event: PointerEvent<HTMLElement>) {
    if (dragStartY.current === null) return;
    const delta = event.clientY - dragStartY.current;
    dragStartY.current = null;
    if (Math.abs(delta) < 36) return;
    suppressClick.current = true;

    setPhase((current) => {
      if (delta < 0) return current === "hidden" || current === "primary" ? "full" : current;
      return current === "full" ? "primary" : current === "primary" ? "hidden" : current;
    });
  }

  function renderHandleButton(
    label: string,
    handlePhase: BottomDrawerPhase,
    onClick: () => void,
  ) {
    return (
      <button
        type="button"
        onPointerDown={startDrag}
        onPointerUp={finishDrag}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onClick();
        }}
        aria-label={label}
        className={cn(
          "flex w-full shrink-0 touch-none items-center justify-center",
          handlePhase === "hidden" ? "h-14" : "h-4",
        )}
      >
        {handlePhase === "primary" ? (
          <span className="h-1 w-7 rounded-full bg-outline-strong" />
        ) : (
          <>
            <span
              className={cn(
                "h-1 w-4 rounded-full bg-outline-strong transition-transform",
                handlePhase === "hidden" ? "-rotate-45" : "rotate-45",
              )}
            />
            <span
              className={cn(
                "-ml-[5px] h-1 w-4 rounded-full bg-outline-strong transition-transform",
                handlePhase === "hidden" ? "rotate-45" : "-rotate-45",
              )}
            />
          </>
        )}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-[60]",
        phase === "hidden" && "pointer-events-none",
        phase === "full" && "pointer-events-none lg:pointer-events-auto",
      )}
      aria-live="polite"
    >
      {(phase === "primary" || phase === "full") && (
        <button
          type="button"
          aria-label="Tutup laci"
          onClick={() => {
            setPhase("primary");
            onClose();
          }}
          className={cn(
            "absolute inset-0 cursor-default bg-black/40 backdrop-blur-xs",
            phase === "full" && "hidden lg:block",
          )}
        />
      )}
      <section
        ref={sectionRef}
        role="dialog"
        aria-modal={phase !== "hidden"}
        aria-label={title}
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl transition-[height,transform] duration-300 ease-out sm:inset-x-4 sm:mx-auto sm:max-w-2xl",
          phase === "hidden" && "h-14",
          phase === "primary" && "h-[min(36dvh,24rem)]",
          phase === "full" && "h-dvh rounded-none",
          className,
        )}
      >
        {phase === "hidden" ? (
          renderHandleButton(`Buka laci ${title}`, phase, () => setPhase("primary"))
        ) : (
          <>
            <div className="shrink-0 px-5 pt-2">
              {renderHandleButton(
                phase === "primary" ? "Buka laci penuh" : "Kembali ke laci ringkas",
                phase,
                () => setPhase((current) => (current === "primary" ? "full" : "primary")),
              )}
              <div className="flex items-center justify-between gap-3 pb-3">
                <h2 className="min-w-0 flex-1 truncate text-base font-semibold text-on-surface md:text-lg">
                  {title}
                </h2>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="text"
                    size="icon"
                    onClick={() => {
                      setPhase("primary");
                      onClose();
                    }}
                    aria-label="Tutup"
                    className="pointer-events-auto text-on-surface-muted hover:bg-surface"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {phase === "primary" && showPrimaryExpandButton ? (
                <div className="flex flex-wrap items-center gap-1">
                  {primaryContent ?? children}
                  <button
                    type="button"
                    aria-label="Tampilkan semua filter"
                    onClick={() => setPhase("full")}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-strong/40 bg-transparent text-on-surface-muted transition hover:bg-surface"
                  >
                    <MoreHorizontal className="size-5" aria-hidden="true" />
                  </button>
                </div>
              ) : phase === "primary" ? (
                primaryContent ?? children
              ) : (
                children
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
