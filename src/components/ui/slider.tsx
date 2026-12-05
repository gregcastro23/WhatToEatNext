import type { InputHTMLAttributes } from "react";

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value"> {
  value?: number | readonly number[];
  onValueChange?: (value: number[]) => void;
}

// `Array.isArray` alone narrows a `readonly number[]` to `any[]`.
const isValueList = (value: SliderProps["value"]): value is readonly number[] =>
  Array.isArray(value);

export const Slider = ({ value, onValueChange, onChange, ...p }: SliderProps) => {
  const scalar = isValueList(value) ? value[0] : value;
  return (
    <input
      type="range"
      value={scalar}
      onChange={(e) => {
        onChange?.(e);
        onValueChange?.([Number(e.target.value)]);
      }}
      {...p}
    />
  );
};