import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { useTheme } from "../../store/themeStore";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  isPassword?: boolean;
  rightElement?: React.ReactNode;
}

export function Input({
  label,
  error,
  containerStyle,
  isPassword = false,
  rightElement,
  style,
  multiline,
  ...rest
}: InputProps) {
  const colors = useTheme();
  const [secure, setSecure] = useState(isPassword);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.danger : colors.border,
          },
          multiline && styles.multilineWrap,
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          style={[
            styles.input,
            { color: colors.text },
            multiline && styles.multilineInput,
            style,
          ]}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setSecure((p) => !p)}
            hitSlop={8}
            style={styles.iconBtn}
          >
            {secure ? (
              <Eye size={18} color={colors.textMuted} />
            ) : (
              <EyeOff size={18} color={colors.textMuted} />
            )}
          </Pressable>
        ) : (
          rightElement
        )}
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  multilineWrap: {
    alignItems: "flex-start",
    paddingVertical: 10,
    minHeight: 96,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 76,
    paddingVertical: 0,
  },
  iconBtn: {
    paddingLeft: 8,
  },
  error: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "500",
  },
});
