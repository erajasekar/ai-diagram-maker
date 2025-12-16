import React from "react";
import type { ColorPickerProps } from './types';

export const ColorPicker: React.FC<ColorPickerProps> = ({
    id,
    value,
    onChange,
    className = "",
    style = {},
}) => {
    const colorValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff";
    return (
        <input
            type="color"
            id={id}
            value={colorValue}
            onChange={e => onChange(e.target.value)}
            className={className}
            style={{ width: 32, height: 32, border: '1px solid #ccc', borderRadius: 4, background: '#fff', ...style }}
        />
    );
};
