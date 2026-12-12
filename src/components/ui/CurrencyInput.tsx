import React from "react";
import { Input } from "./Input";
import type { ViewStyle } from "react-native";

interface CurrencyInputProps {
  label?: string;
  value: number;
  onChangeValue: (val: number) => void;
  error?: string;
  placeholder?: string;
  containerStyle?: ViewStyle;
  editable?: boolean;
}

export function CurrencyInput({
  label,
  value,
  onChangeValue,
  error,
  placeholder = "0",
  containerStyle,
  editable = true,
}: CurrencyInputProps) {
  const formatted = value > 0 ? value.toLocaleString("id-ID") : "";

  const handleChangeText = (text: string) => {
    const digits = text.replace(/\D/g, "");
    onChangeValue(digits ? Number(digits) : 0);
  };

  return (
    <Input
      label={label}
      value={formatted}
      onChangeText={handleChangeText}
      keyboardType="numeric"
      placeholder={placeholder}
      error={error}
      containerStyle={containerStyle}
      editable={editable}
    />
  );
}
