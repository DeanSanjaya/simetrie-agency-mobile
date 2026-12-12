import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react-native";
import { useToastStore } from "../../store/toastStore";
import { useTheme } from "../../store/themeStore";

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hideToast = useToastStore((s) => s.hideToast);
  const colors = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;

  useEffect(() => {
    if (!toast) return;
    opacity.setValue(0);
    translateY.setValue(-16);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: 22,
        bounciness: 6,
      }),
    ]).start();

    const timer = setTimeout(hideToast, 3200);
    return () => clearTimeout(timer);
  }, [toast, hideToast, opacity, translateY]);

  if (!toast) return null;

  const bg =
    toast.type === "error"
      ? colors.danger
      : toast.type === "info"
        ? colors.info
        : colors.success;

  const Icon =
    toast.type === "error"
      ? AlertCircle
      : toast.type === "info"
        ? Info
        : CheckCircle2;

  return (
    <SafeAreaView
      pointerEvents="box-none"
      edges={["top"]}
      style={styles.wrapper}
    >
      <Animated.View
        style={[
          styles.toast,
          {
            backgroundColor: bg,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Icon size={18} color="#ffffff" />
        <Text style={styles.text} numberOfLines={3}>
          {toast.message}
        </Text>
        <Pressable onPress={hideToast} hitSlop={8}>
          <X size={16} color="#ffffff" />
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 8,
    left: 16,
    right: 16,
    zIndex: 999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    flex: 1,
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
});
