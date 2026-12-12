import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { useTheme } from "../../store/themeStore";
import { getAssetUrl, getInitials } from "../../utils/formatters";

interface BadgeProps {
  label: string;
  tone?: "brand" | "success" | "warning" | "danger" | "info" | "purple" | "neutral";
  style?: ViewStyle;
}

export function Badge({ label, tone = "neutral", style }: BadgeProps) {
  const colors = useTheme();

  const palette: Record<NonNullable<BadgeProps["tone"]>, { bg: string; fg: string }> = {
    brand: { bg: colors.brandSoft, fg: colors.brand },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
    purple: { bg: colors.purpleSoft, fg: colors.purple },
    neutral: { bg: colors.elevated, fg: colors.textSecondary },
  };

  const p = palette[tone];
  return (
    <View style={[styles.badge, { backgroundColor: p.bg }, style]}>
      <Text style={[styles.badgeText, { color: p.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || "").toLowerCase();
  let tone: NonNullable<BadgeProps["tone"]> = "neutral";

  if (
    s === "completed" ||
    s === "done" ||
    s === "paid" ||
    s === "approved" ||
    s === "deal"
  ) {
    tone = "success";
  } else if (
    s === "on track" ||
    s === "in progress" ||
    s === "available" ||
    s === "contacted"
  ) {
    tone = "brand";
  } else if (
    s === "review" ||
    s === "on review" ||
    s === "pending" ||
    s === "revision" ||
    s === "follow up" ||
    s === "negosiasion" ||
    s === "contract sent"
  ) {
    tone = "warning";
  } else if (
    s === "at risk" ||
    s === "overdue" ||
    s === "rejected" ||
    s === "rejection" ||
    s === "lost" ||
    s === "expired"
  ) {
    tone = "danger";
  }

  return <Badge label={status || "—"} tone={tone} />;
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  const p = (priority || "").toLowerCase();
  const tone: NonNullable<BadgeProps["tone"]> =
    p === "high" ? "danger" : p === "medium" ? "warning" : "info";
  return <Badge label={priority || "Medium"} tone={tone} />;
}

interface AvatarProps {
  name?: string | null;
  imageUrl?: string | null;
  size?: number;
}

export function Avatar({ name, imageUrl, size = 36 }: AvatarProps) {
  const colors = useTheme();
  const resolved = getAssetUrl(imageUrl);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [resolved]);

  if (resolved && !imgError) {
    return (
      <Image
        source={{ uri: resolved }}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.elevated,
        }}
        contentFit="cover"
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.brandSoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          color: colors.brand,
          fontWeight: "700",
          fontSize: Math.max(11, Math.round(size * 0.36)),
        }}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
