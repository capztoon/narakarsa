"use client";

import { Search, X } from "lucide-react";
import { Input } from "../1_atoms";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Cari di Narakarsa...",
  autoFocus = false,
}: SearchBarProps) {
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <Input
        variant="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
        leftIcon={<Search className="h-4 w-4" />}
        className="pr-10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Hapus pencarian"
          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-on-surface-muted hover:bg-surface"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}