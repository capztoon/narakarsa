"use client";

import {
  Children,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

type CarouselOrientation = "horizontal" | "vertical" | "responsive";
type CarouselDisplayMode = "fit" | "single" | "autoscroll";

interface CarouselProps {
  children: ReactNode;
  totalDots?: number;
  orientation?: CarouselOrientation;
  displayMode?: CarouselDisplayMode;
  mobileDisplayMode?: CarouselDisplayMode;
  autoScrollIntervalMs?: number;
  fitViewportBottomInset?: number;
  fitPageCount?: number;
  peek?: boolean;
  className?: string;
  viewportClassName?: string;
  ariaLabel?: string;
  itemLabel?: string;
  showArrows?: boolean;
  arrowInset?: number;
  contentInset?: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  scrollLeft: number;
  scrollTop: number;
  moved: boolean;
}

export function Carousel({
  children,
  totalDots,
  orientation = "horizontal",
  displayMode = "fit",
  mobileDisplayMode,
  autoScrollIntervalMs = 5000,
  fitViewportBottomInset = 0,
  fitPageCount,
  peek = false,
  className,
  viewportClassName,
  ariaLabel = "Carousel",
  itemLabel = "slide",
  showArrows = true,
  arrowInset,
  contentInset = 16,
}: CarouselProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const activeIndexRef = useRef(0);
  const dragListenersRef = useRef<{
    move: (event: PointerEvent) => void;
    end: (event: PointerEvent) => void;
    cancel: (event: PointerEvent) => void;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [fitViewportHeight, setFitViewportHeight] = useState<number>();
  const [fitHasOverflow, setFitHasOverflow] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isManuallyPlaying, setIsManuallyPlaying] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const itemCount = Math.max(totalDots ?? Children.count(children), 0);
  const isVertical = orientation === "vertical" || (orientation === "responsive" && isWide);
  const currentIndex = Math.min(activeIndex, Math.max(itemCount - 1, 0));
  const resolvedDisplayMode =
    !isWide && mobileDisplayMode ? mobileDisplayMode : displayMode;
  const showPeek = peek && resolvedDisplayMode === "fit" && !isVertical;
  const isFullSlide =
    resolvedDisplayMode === "single" || resolvedDisplayMode === "autoscroll";
  const effectiveItemCount =
    resolvedDisplayMode === "fit" && isVertical
      ? fitPageCount ??
        (!fitHasOverflow ? 1 : itemCount)
      : itemCount;
  const isAutoplayPaused =
    isManuallyPaused ||
    ((isHovered || hasFocus) && !isManuallyPlaying) ||
    prefersReducedMotion;

  useEffect(() => {
    if (orientation !== "responsive" && !mobileDisplayMode) return;

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateOrientation = () => {
      setIsWide(mediaQuery.matches);
      activeIndexRef.current = 0;
      setActiveIndex(0);
    };
    updateOrientation();
    mediaQuery.addEventListener("change", updateOrientation);

    return () => mediaQuery.removeEventListener("change", updateOrientation);
  }, [orientation, mobileDisplayMode]);

  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0;
      viewportRef.current.scrollTop = 0;
    }
    activeIndexRef.current = 0;
  }, [isVertical]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    Array.from(viewport.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (contentInset > 0) {
        child.style.marginInline = `${contentInset}px`;
        child.style.width = `calc(100% - ${contentInset * 2}px)`;
        child.style.minWidth = `calc(100% - ${contentInset * 2}px)`;
        child.style.maxWidth = `calc(100% - ${contentInset * 2}px)`;
      } else {
        child.style.marginInline = "";
        child.style.width = "";
        child.style.minWidth = "";
        child.style.maxWidth = "";
      }
    });
  }, [contentInset, isVertical, itemCount, isWide, resolvedDisplayMode]);

  useEffect(() => {
    if (resolvedDisplayMode !== "fit" || !isVertical) return;

    const updateFitHeight = () => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const top = viewport.getBoundingClientRect().top;
      const availableHeight =
        window.innerHeight - Math.max(top, 0) - fitViewportBottomInset;
      const nextHeight = Math.max(0, Math.floor(availableHeight));
      setFitViewportHeight(nextHeight);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const currentViewport = viewportRef.current;
          if (!currentViewport) return;
          setFitHasOverflow(
            currentViewport.scrollHeight > currentViewport.clientHeight + 1,
          );
        });
      });
    };

    updateFitHeight();
    window.addEventListener("resize", updateFitHeight);
    window.addEventListener("scroll", updateFitHeight, true);

    return () => {
      window.removeEventListener("resize", updateFitHeight);
      window.removeEventListener("scroll", updateFitHeight, true);
    };
  }, [fitViewportBottomInset, isVertical, resolvedDisplayMode]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);
    return () => mediaQuery.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (
      resolvedDisplayMode !== "autoscroll" ||
      itemCount <= 1 ||
      autoScrollIntervalMs <= 0 ||
      isAutoplayPaused
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const viewport = viewportRef.current;
      if (!viewport || document.hidden) return;

      const nextIndex = (activeIndexRef.current + 1) % itemCount;
      const maxScroll = isVertical
        ? viewport.scrollHeight - viewport.clientHeight
        : viewport.scrollWidth - viewport.clientWidth;
      const target = itemCount > 1 ? (nextIndex / (itemCount - 1)) * maxScroll : 0;

      viewport.scrollTo({
        [isVertical ? "top" : "left"]: target,
        behavior: "smooth",
      });
      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
    }, autoScrollIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [
    autoScrollIntervalMs,
    isAutoplayPaused,
    isVertical,
    itemCount,
    resolvedDisplayMode,
  ]);

  useEffect(() => {
    return () => {
      const listeners = dragListenersRef.current;
      if (!listeners) return;
      document.removeEventListener("pointermove", listeners.move);
      document.removeEventListener("pointerup", listeners.end);
      document.removeEventListener("pointercancel", listeners.cancel);
    };
  }, []);

  const handleScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport || itemCount <= 1) return;

    const maxScroll = isVertical
      ? viewport.scrollHeight - viewport.clientHeight
      : viewport.scrollWidth - viewport.clientWidth;
    if (maxScroll <= 0) return;

    const scrollOffset = isVertical ? viewport.scrollTop : viewport.scrollLeft;
    const index = Math.round((scrollOffset / maxScroll) * (itemCount - 1));
    const nextIndex = Math.min(Math.max(index, 0), itemCount - 1);
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
  };

  const scrollToIndex = (index: number) => {
    const viewport = viewportRef.current;
    if (!viewport || itemCount <= 1) return;

    const maxScroll = isVertical
      ? viewport.scrollHeight - viewport.clientHeight
      : viewport.scrollWidth - viewport.clientWidth;
    const target = (index / (itemCount - 1)) * maxScroll;

    viewport.scrollTo({
      [isVertical ? "top" : "left"]: target,
      behavior: "smooth",
    });
    activeIndexRef.current = index;
    setActiveIndex(index);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (resolvedDisplayMode === "autoscroll") {
      setIsManuallyPaused(true);
      setIsManuallyPlaying(false);
    }
    if (event.pointerType !== "mouse" || event.button !== 0 || itemCount <= 1) return;

    const viewport = viewportRef.current;
    if (!viewport) return;

    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
      moved: false,
    };

    const move = (pointerEvent: PointerEvent) => {
      const dragState = dragStateRef.current;
      const currentViewport = viewportRef.current;
      if (
        !dragState ||
        !currentViewport ||
        pointerEvent.pointerId !== dragState.pointerId
      ) {
        return;
      }

      const deltaX = pointerEvent.clientX - dragState.startX;
      const deltaY = pointerEvent.clientY - dragState.startY;
      const distance = isVertical ? deltaY : deltaX;

      if (!dragState.moved && Math.abs(distance) < 5) return;

      dragState.moved = true;
      pointerEvent.preventDefault();
      setIsDragging(true);
      if (isVertical) {
        currentViewport.scrollTop = dragState.scrollTop - deltaY;
      } else {
        currentViewport.scrollLeft = dragState.scrollLeft - deltaX;
      }
    };

    const end = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== event.pointerId) return;

      const currentViewport = viewportRef.current;
      const didMove = dragStateRef.current?.moved ?? false;
      if (didMove) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
      dragStateRef.current = null;
      setIsDragging(false);
      if (currentViewport && didMove) {
        const maxScroll = isVertical
          ? currentViewport.scrollHeight - currentViewport.clientHeight
          : currentViewport.scrollWidth - currentViewport.clientWidth;
        const scrollOffset = isVertical
          ? currentViewport.scrollTop
          : currentViewport.scrollLeft;
        const targetIndex = maxScroll > 0
          ? Math.round((scrollOffset / maxScroll) * (itemCount - 1))
          : 0;
        window.requestAnimationFrame(() => scrollToIndex(targetIndex));
      }
      removeDragListeners();
    };

    const cancel = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== event.pointerId) return;
      dragStateRef.current = null;
      setIsDragging(false);
      removeDragListeners();
    };

    function removeDragListeners() {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", end);
      document.removeEventListener("pointercancel", cancel);
      dragListenersRef.current = null;
    }

    dragListenersRef.current = { move, end, cancel };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", cancel);
  };

  const handleClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  };

  const previousLabel = `${itemLabel} sebelumnya`;
  const nextLabel = `${itemLabel} berikutnya`;

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
        setIsManuallyPlaying(false);
      }}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => {
        setHasFocus(true);
        setIsManuallyPlaying(false);
      }}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setHasFocus(false);
        }
      }}
      className={cn(
        "relative flex w-full max-w-full min-w-0 gap-3",
        isVertical ? "flex-row items-stretch" : "flex-col items-center",
        className,
      )}
    >
      <div className={cn("relative min-w-0 max-w-full", isVertical ? "flex-1" : "w-full")}>
        <div
          ref={viewportRef}
          role="region"
          aria-label={ariaLabel}
          tabIndex={0}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onClickCapture={handleClickCapture}
          onDragStart={(event) => event.preventDefault()}
          className={cn(
            "min-w-0 w-full max-w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            isVertical
              ? cn(
                  "flex flex-col overflow-y-auto",
                  isFullSlide ? "gap-0" : "gap-3",
                  isDragging ? "snap-none" : "snap-y snap-mandatory",
                )
              : cn(
                  "flex flex-row overflow-x-auto",
                  isFullSlide ? "gap-0" : "gap-3",
                  contentInset > 0
                    ? "snap-none"
                    : isDragging
                      ? "snap-none"
                      : "snap-x snap-mandatory",
                ),
            showPeek &&
              "pl-0 pr-[18%] [&>*]:!w-full [&>*]:!min-w-full [&>*]:!max-w-full [&>*]:!basis-full [&>*]:!shrink-0 [&>*]:!snap-start",
            itemCount > 1 && (isDragging ? "cursor-grabbing" : "cursor-grab"),
            viewportClassName,
          )}
          style={{
            touchAction: isVertical ? "pan-x" : "pan-y",
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            maxHeight:
              isVertical && resolvedDisplayMode === "fit" && fitViewportHeight !== undefined
                ? `${fitViewportHeight}px`
                : undefined,
          }}
        >
          {children}
        </div>

        {showArrows && effectiveItemCount > 1 && (
          <>
            {currentIndex > 0 && (
              <button
                type="button"
                aria-label={previousLabel}
                onClick={() => {
                  if (resolvedDisplayMode === "autoscroll") {
                    setIsManuallyPaused(true);
                    setIsManuallyPlaying(false);
                  }
                  scrollToIndex(currentIndex - 1);
                }}
                className={cn(
                  "absolute z-10 place-items-center rounded-full bg-white/90 text-on-surface shadow-md transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isVertical
                    ? "grid size-7 left-1/2 top-2 -translate-x-1/2"
                    : showPeek
                        ? "grid size-7 left-9 top-1/2 -translate-y-1/2"
                        : "grid size-7 left-9 top-1/2 -translate-y-1/2",
                )}
                style={!isVertical && arrowInset !== undefined ? { left: arrowInset } : undefined}
              >
                {isVertical ? (
                  <ChevronUp className="size-5" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="size-4" aria-hidden="true" />
                )}
              </button>
            )}
            {currentIndex < effectiveItemCount - 1 && (
              <button
                type="button"
                aria-label={nextLabel}
                onClick={() => {
                  if (resolvedDisplayMode === "autoscroll") {
                    setIsManuallyPaused(true);
                    setIsManuallyPlaying(false);
                  }
                  scrollToIndex(currentIndex + 1);
                }}
                className={cn(
                  "absolute z-10 place-items-center rounded-full bg-white/90 text-on-surface shadow-md transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isVertical
                    ? "grid size-7 bottom-2 left-1/2 -translate-x-1/2"
                    : showPeek
                        ? "grid size-7 right-9 top-1/2 -translate-y-1/2"
                        : "grid size-7 right-9 top-1/2 -translate-y-1/2",
                )}
                style={!isVertical && arrowInset !== undefined ? { right: arrowInset } : undefined}
              >
                {isVertical ? (
                  <ChevronDown className="size-5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-4" aria-hidden="true" />
                )}
              </button>
            )}
          </>
        )}
      </div>

      {itemCount > 1 && (effectiveItemCount > 1 || fitPageCount === 1) && (
        <div
          className={cn(
            "flex shrink-0 items-center justify-center gap-1.5",
            isVertical ? "flex-col" : "flex-row",
          )}
        >
          <div className={cn("flex items-center justify-center gap-1.5", isVertical && "flex-col")}>
            {Array.from({ length: Math.max(effectiveItemCount, 1) }).map((_, index) => {
              const isActive = index === currentIndex;
              return (
                <button
                  key={index}
                  type="button"
                  aria-label={`Tampilkan ${itemLabel} ${index + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    if (resolvedDisplayMode === "autoscroll") {
                      setIsManuallyPaused(true);
                      setIsManuallyPlaying(false);
                    }
                    scrollToIndex(index);
                  }}
                  className={cn(
                    "rounded-full transition-all duration-300",
                    isActive
                      ? isVertical
                        ? "h-5 w-2 bg-primary"
                        : "h-2 w-6 bg-primary"
                      : "h-2 w-2 bg-outline-strong/30 hover:bg-outline-strong/60",
                  )}
                />
              );
            })}
          </div>
          {resolvedDisplayMode === "autoscroll" && (
            <button
              type="button"
              aria-label={isManuallyPaused ? "Lanjutkan putar otomatis" : "Jeda putar otomatis"}
              aria-pressed={isManuallyPaused}
              disabled={prefersReducedMotion}
              onClick={() => {
                if (isManuallyPaused) {
                  setIsManuallyPaused(false);
                  setIsManuallyPlaying(true);
                } else {
                  setIsManuallyPaused(true);
                  setIsManuallyPlaying(false);
                }
              }}
              className="grid size-8 place-items-center rounded-full text-on-surface-muted transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isManuallyPaused ? (
                <Play className="size-4" aria-hidden="true" />
              ) : (
                <Pause className="size-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
