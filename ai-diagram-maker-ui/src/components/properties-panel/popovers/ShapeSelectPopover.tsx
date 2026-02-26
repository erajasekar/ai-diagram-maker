"use client";

import React from 'react';
import { Shapes } from 'lucide-react';
import Image from 'next/image';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import type { ShapeSelectPopoverProps } from '../types';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

/**
 * ShapeSelectPopover - Icon-based shape selector
 *
 * Displays all D2 shapes in a scrollable grid layout
 */
export function ShapeSelectPopover({ value, onChange }: ShapeSelectPopoverProps) {
  const handleSelect = (shape: string) => {
    onChange(shape);
  };

  return (
    <IconPopoverShell
      icon={<Shapes className="h-4 w-4" />}
      ariaLabel="Shape"
      contentClassName="w-[280px] p-2"
    >
      {({ close }) => (
        <div className="grid grid-cols-5 gap-1.5 max-h-[200px] overflow-y-auto">
          {D2_SHAPES.map((shape) => (
            <PopoverOptionButton
              key={shape}
              isSelected={value === shape}
              onClick={() => {
                handleSelect(shape);
                close();
              }}
              tooltip={shape}
              className="p-1.5 w-auto h-auto hover:scale-105"
            >
              <Image
                src={`/shapes/${shape}.svg`}
                alt={shape}
                width={24}
                height={24}
                className="w-6 h-6 object-contain"
              />
            </PopoverOptionButton>
          ))}
        </div>
      )}
    </IconPopoverShell>
  );
}
