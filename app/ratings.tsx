import React from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react-native";
import { ratingsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { formatDate } from "@/utils/formatters";
import { isClientRole } from "@/utils/roles";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function RatingsScreen() {
  const colors = useTheme();

  const ratingsQ = useQuery({
    queryKey: ["ratings"],
    queryFn: ratingsApi.getAll,
  });

  const summary = ratingsQ.data?.summary;
  const ratings = ratingsQ.data?.ratings ?? [];

  return (
    <RoleGuard allow={(r) => !isClientRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Rating Klien"
          subtitle={`${summary?.totalRatings ?? 0} ulasan`}
          showBack
        />

        {ratingsQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={ratings}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={ratingsQ.isRefetching}
                onRefresh={() => {
                  ratingsQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            ListHeaderComponent={
              summary ? (
                <Card style={styles.summaryCard}>
                  <View style={styles.overallRow}>
                    <Star size={28} color="#f59e0b" fill="#f59e0b" />
                    <Text style={[styles.overallVal, { color: colors.text }]}>
                      {Number(summary.overall || 0).toFixed(1)}
                    </Text>
                    <Text style={[styles.overallSub, { color: colors.textMuted }]}>
                      / 5.0 ({summary.totalRatings} rating)
                    </Text>
                  </View>
                  <View style={styles.metricsGrid}>
                    {[
                      ["Komunikasi", summary.communication],
                      ["Harga", summary.price],
                      ["Ketepatan Waktu", summary.timeliness],
                      ["Grafis", summary.graphicQuality],
                      ["Video", summary.videoQuality],
                      ["PM", summary.pmPerformance],
                    ].map(([lbl, val]) => (
                      <View
                        key={String(lbl)}
                        style={[
                          styles.metricChip,
                          { backgroundColor: colors.elevated },
                        ]}
                      >
                        <Text
                          style={[styles.metricLbl, { color: colors.textMuted }]}
                        >
                          {lbl}
                        </Text>
                        <Text
                          style={[styles.metricVal, { color: colors.text }]}
                        >
                          {Number(val || 0).toFixed(1)} ★
                        </Text>
                      </View>
                    ))}
                  </View>
                </Card>
              ) : undefined
            }
            renderItem={({ item }) => (
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.clientName, { color: colors.text }]}>
                    {item.client?.name || "Klien"}
                  </Text>
                  <View style={styles.starPill}>
                    <Star size={14} color="#f59e0b" fill="#f59e0b" />
                    <Text style={[styles.starVal, { color: colors.text }]}>
                      {Number(item.overall).toFixed(1)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.invRef, { color: colors.brand }]}>
                  {item.invoice?.invoiceNumber || item.invoiceId} •{" "}
                  {formatDate(item.createdAt)}
                </Text>
                <Text style={[styles.comment, { color: colors.textSecondary }]}>
                  “{item.comment}”
                </Text>
              </Card>
            )}
            ListEmptyComponent={
              <EmptyState
                title="Belum ada rating klien"
                icon={<Star size={24} color={colors.textMuted} />}
              />
            }
          />
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  summaryCard: { marginBottom: 4 },
  overallRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  overallVal: { fontSize: 28, fontWeight: "800" },
  overallSub: { fontSize: 13 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metricChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: "30%",
  },
  metricLbl: { fontSize: 10, fontWeight: "600" },
  metricVal: { fontSize: 13, fontWeight: "700", marginTop: 1 },
  card: { padding: 14 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  clientName: { fontSize: 15, fontWeight: "700" },
  starPill: { flexDirection: "row", alignItems: "center", gap: 4 },
  starVal: { fontSize: 14, fontWeight: "800" },
  invRef: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  comment: { fontSize: 13, lineHeight: 19, marginTop: 8, fontStyle: "italic" },
});
