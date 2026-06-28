"use client";

import { Input } from "@heroui/react";
import { normalizeDigits } from "../lib/format";

type NormalizedNumberInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "inputMode" | "value" | "onChange"
> & {
  value: string;
  onValueChange: (value: string) => void;
  allowDecimal?: boolean;
  formatThousands?: boolean;
};

export default function NormalizedNumberInput({
  value,
  onValueChange,
  allowDecimal = false,
  formatThousands = false,
  ...props
}: NormalizedNumberInputProps) {
  const formatValue = (nextValue: string) => {
    if (!formatThousands || nextValue === "") return nextValue;

    if (!allowDecimal) {
      return new Intl.NumberFormat("en-US").format(Number(nextValue));
    }

    const [integerPart, decimalPart] = nextValue.split(".");
    const formattedInteger = integerPart
      ? new Intl.NumberFormat("en-US").format(Number(integerPart))
      : "";
    return decimalPart !== undefined
      ? `${formattedInteger}.${decimalPart}`
      : formattedInteger;
  };

  const normalize = (nextValue: string) => {
    const normalized = normalizeDigits(nextValue);
    const pattern = allowDecimal ? /[^0-9.]/g : /[^0-9]/g;
    const cleaned = normalized.replace(pattern, "");
    if (!allowDecimal) return cleaned;

    const [first, ...rest] = cleaned.split(".");
    return rest.length > 0 ? `${first}.${rest.join("")}` : first;
  };

  return (
    <Input
      {...props}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      value={formatValue(value)}
      onChange={(event) => onValueChange(normalize(event.target.value))}
    />
  );
}
