"use client";

import { ASPECT_RATIOS, type AspectRatio } from "@/lib/diagram-export";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export function AspectRatioMenuItems(props: {
  value: AspectRatio | null;
  onChange: (value: AspectRatio) => void;
  /** When true, keep menu open while selecting. */
  keepOpenOnSelect?: boolean;
  className?: string;
  showCheckmark?: boolean;
}) {
  const { value, onChange, keepOpenOnSelect = false, className, showCheckmark = true } = props;

  return (
    <>
      {ASPECT_RATIOS.map((ratio) => (
        <DropdownMenuItem
          key={ratio.value}
          className={className ?? "cursor-pointer"}
          {...(keepOpenOnSelect
            ? {
                onSelect: (e) => {
                  e.preventDefault();
                  onChange(ratio.value);
                },
              }
            : { onClick: () => onChange(ratio.value) })}
        >
          {showCheckmark && (
            <span className="mr-2 inline-flex w-3 justify-center">
              {value === ratio.value ? "✓" : ""}
            </span>
          )}
          {ratio.label}
        </DropdownMenuItem>
      ))}
    </>
  );
}

