"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";

export type SearchableSelectOption = {
  value: string;
  label: string;
};

export function SearchableSelect({
  id,
  value,
  options,
  onChange,
  placeholder = "Select",
  searchPlaceholder = "Search...",
  className = "",
  disabled = false
}: {
  id?: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((option) => `${option.label} ${option.value}`.toLowerCase().includes(normalized));
  }, [options, query]);

  function closeSoon() {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setQuery("");
    }, 120);
  }

  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }

  return (
    <div className={`searchable-select ${className}`} onBlur={closeSoon} onFocus={cancelClose}>
      <button
        id={id}
        className="input searchable-select-trigger"
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label ?? placeholder}</span>
        <ChevronDown size={16} />
      </button>
      {open ? (
        <div className="searchable-select-menu" role="listbox">
          <div className="searchable-select-search">
            <Search size={14} />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(false);
                  setQuery("");
                }
              }}
            />
          </div>
          <div className="searchable-select-options">
            {filteredOptions.map((option) => (
              <button
                className={`searchable-select-option ${option.value === value ? "active" : ""}`}
                key={`${option.value}-${option.label}`}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setQuery("");
                }}
              >
                <span>{option.label}</span>
                {option.value === value ? <Check size={14} /> : null}
              </button>
            ))}
            {!filteredOptions.length ? (
              <div className="searchable-select-empty">No options found</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
