import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react-native";
import { useToastStore } from "../../store/toastStore";
import { useTheme } from "../../store/themeStore";

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hideToast = useToastStore((s) => s.hideToast);
  const colors = useTheme();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, 3200);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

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
      <View style={[styles.toast, { backgroundColor: bg }]}>
        <Icon size={18} color="#ffffff" />
        <Text style={styles.text} numberOfLines={3}>
          {toast.message}
        </Text>
        <Pressable onPress={hideToast} hitSlop={8}>
          <X size={16} color="#ffffff" />
        </Pressable>
      </View>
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
