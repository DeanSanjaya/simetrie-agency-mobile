import React, { useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../../store/themeStore";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
  fullWidth = false,
}: ButtonProps) {
  const colors = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const isDisabled = disabled || loading;

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  const bgMap: Record<ButtonVariant, string> = {
    primary: colors.brand,
    secondary: colors.elevated,
    outline: "transparent",
    danger: colors.danger,
    ghost: "transparent",
  };

  const txtMap: Record<ButtonVariant, string> = {
    primary: "#ffffff",
    secondary: colors.text,
    outline: colors.text,
    danger: "#ffffff",
    ghost: colors.brand,
  };

  const borderMap: Record<ButtonVariant, string> = {
    primary: colors.brand,
    secondary: colors.border,
    outline: colors.border,
    danger: colors.danger,
    ghost: "transparent",
  };

  const padMap: Record<
    ButtonSize,
    { paddingVertical: number; paddingHorizontal: number; fontSize: number }
  > = {
    sm: { paddingVertical: 7, paddingHorizontal: 12, fontSize: 12 },
    md: { paddingVertical: 11, paddingHorizontal: 16, fontSize: 14 },
    lg: { paddingVertical: 14, paddingHorizontal: 20, fontSize: 15 },
  };

  return (
    <Animated.View
      style={[
        { transform: [{ scale }] },
        fullWidth && styles.fullWidth,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => !isDisabled && animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.base,
          {
            backgroundColor: bgMap[variant],
            borderColor: borderMap[variant],
            paddingVertical: padMap[size].paddingVertical,
            paddingHorizontal: padMap[size].paddingHorizontal,
            opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1,
          },
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={txtMap[variant]} />
        ) : (
          <>
            {icon}
            <Text
              style={[
                styles.text,
                {
                  color: txtMap[variant],
                  fontSize: padMap[size].fontSize,
                },
                textStyle,
              ]}
            >
              {title}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  fullWidth: {
    width: "100%",
  },
  text: {
    fontWeight: "600",
  },
});
