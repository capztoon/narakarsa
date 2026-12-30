"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import { Input } from "./Input";
import { cn } from "@/lib/utils";

const DATE_PLACEHOLDER = "HH/BB/TTTT";
const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

interface DatePickerInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  autoComplete?: string;
  feedback?: ReactNode;
}

interface CalendarMonth {
  year: number;
  month: number;
}

function daysInMonth(year: number, month: number) {
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthLengths = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return monthLengths[month - 1] ?? 0;
}

function toIsoDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayIsoDate() {
  const today = new Date();
  return toIsoDate(today.getFullYear(), today.getMonth() + 1, today.getDate());
}

function formatIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

function parseDisplayDate(value: string, maxDate: string) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return "";

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (
    year < 1900 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month)
  ) {
    return "";
  }

  const isoDate = toIsoDate(year, month, day);
  return maxDate && isoDate > maxDate ? "" : isoDate;
}

export function DatePickerInput({
  id,
  label,
  value,
  onChange,
  required,
  autoComplete,
  feedback,
}: DatePickerInputProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [displayValue, setDisplayValue] = useState(() => formatIsoDate(value));
  const [today, setToday] = useState("");
  const [latestCalendarMonth, setLatestCalendarMonth] = useState<CalendarMonth | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<CalendarMonth | null>(null);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const validTypedDate = parseDisplayDate(displayValue, today);

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    const currentDate = getTodayIsoDate();
    setToday(currentDate);
    setDisplayValue(nextValue);
    onChange(parseDisplayDate(nextValue, currentDate));
  }

  function changeMonth(amount: number) {
    setShowYearPicker(false);
    setCalendarMonth((current) => {
      if (!current) return current;
      const next = new Date(current.year, current.month - 1 + amount, 1);
      return { year: next.getFullYear(), month: next.getMonth() + 1 };
    });
  }

  function selectDay(day: number) {
    if (!calendarMonth) return;
    const isoDate = toIsoDate(calendarMonth.year, calendarMonth.month, day);
    if (today && isoDate > today) return;
    setDisplayValue(formatIsoDate(isoDate));
    onChange(isoDate);
    setIsOpen(false);
  }

  const monthTitle = calendarMonth
    ? new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
        new Date(calendarMonth.year, calendarMonth.month - 1, 1),
      )
    : "";
  const firstWeekday = calendarMonth
    ? (new Date(calendarMonth.year, calendarMonth.month - 1, 1).getDay() + 6) % 7
    : 0;
  const dayCount = calendarMonth
    ? daysInMonth(calendarMonth.year, calendarMonth.month)
    : 0;
  const canGoForward =
    !!calendarMonth &&
    !!latestCalendarMonth &&
    toIsoDate(calendarMonth.year, calendarMonth.month, 1) >=
      toIsoDate(latestCalendarMonth.year, latestCalendarMonth.month, 1);

  return (
    <div ref={rootRef} className="relative w-full">
      <Input
        id={id}
        label={label}
        type="text"
        inputMode="numeric"
        autoComplete={autoComplete}
        placeholder={DATE_PLACEHOLDER}
        value={displayValue}
        onChange={handleInputChange}
        onBlur={() => {
          if (validTypedDate) setDisplayValue(formatIsoDate(validTypedDate));
        }}
        required={required}
        feedback={feedback}
        pattern="\d{1,2}/\d{1,2}/\d{4}"
        className="pr-12"
      />
      <button
        type="button"
        aria-label="Pilih tanggal lahir"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={`${id}-calendar`}
        onClick={() => {
          const currentDate = getTodayIsoDate();
          const [todayYear, todayMonth] = currentDate.split("-").map(Number);
          const latestMonth = { year: todayYear, month: todayMonth };
          setToday(currentDate);
          setLatestCalendarMonth(latestMonth);
          setShowYearPicker(false);
          if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const [year, month] = value.split("-").map(Number);
            setCalendarMonth({ year, month });
          } else if (!isOpen) {
            setCalendarMonth(latestMonth);
          }
          setIsOpen((open) => !open);
        }}
        className="absolute right-1 top-[1.55rem] grid size-9 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <CalendarDays className="size-[18px]" aria-hidden="true" />
      </button>

      {isOpen && calendarMonth && (
        <div
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Pilih tanggal lahir"
          className="date-picker-popup absolute left-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-outline bg-white p-3 text-on-surface shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() => changeMonth(-1)}
              className="grid size-9 place-items-center rounded-xl text-on-surface-muted transition hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Pilih tahun, saat ini ${calendarMonth.year}`}
              aria-expanded={showYearPicker}
              onClick={() => setShowYearPicker((open) => !open)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold capitalize transition hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {monthTitle}
              {showYearPicker ? (
                <ChevronUp className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              disabled={canGoForward}
              onClick={() => changeMonth(1)}
              className="grid size-9 place-items-center rounded-xl text-on-surface-muted transition hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          {showYearPicker ? (
            <div
              role="listbox"
              aria-label="Pilih tahun"
              className="grid max-h-48 grid-cols-4 gap-1 overflow-y-auto"
            >
              {Array.from(
                { length: (latestCalendarMonth?.year ?? calendarMonth.year) - 1899 },
                (_, index) => (latestCalendarMonth?.year ?? calendarMonth.year) - index,
              ).map((year) => (
                <button
                  key={year}
                  type="button"
                  role="option"
                  aria-selected={calendarMonth.year === year}
                  onClick={() => {
                    setCalendarMonth((current) => current && { ...current, year });
                    setShowYearPicker(false);
                  }}
                  className={cn(
                    "h-9 rounded-xl text-sm transition hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    calendarMonth.year === year && "bg-tonal font-semibold text-on-tonal",
                  )}
                >
                  {year}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((weekday) => (
                <span
                  key={weekday}
                  className="grid h-8 place-items-center text-[11px] font-medium text-on-surface-muted"
                >
                  {weekday}
                </span>
              ))}
              {Array.from({ length: firstWeekday }, (_, index) => (
                <span key={`empty-${index}`} aria-hidden="true" />
              ))}
              {Array.from({ length: dayCount }, (_, index) => {
                const day = index + 1;
                const isoDate = toIsoDate(calendarMonth.year, calendarMonth.month, day);
                const isSelected = isoDate === value;
                const isToday = isoDate === today;
                const isFuture = !!today && isoDate > today;

                return (
                  <button
                    key={day}
                    type="button"
                    aria-label={`${day} ${monthTitle}`}
                    aria-pressed={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    disabled={isFuture}
                    onClick={() => selectDay(day)}
                    className={cn(
                      "grid size-9 place-items-center rounded-xl text-sm transition hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:text-on-surface-muted/40",
                      isSelected && "bg-primary font-semibold text-white hover:bg-primary",
                      isToday && !isSelected && "font-semibold text-primary",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
