import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Award, Trophy } from "lucide-react-native";
import { leaderboardApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { isClientRole } from "@/utils/roles";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar, Badge } from "@/components/ui/Badges";
import { SelectModal } from "@/components/ui/SelectModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function LeaderboardScreen() {
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const [roleFilter, setRoleFilter] = useState("");

  const leaderboardQ = useQuery({
    queryKey: ["leaderboard", roleFilter],
    queryFn: () =>
      leaderboardApi.get({
        role: roleFilter || undefined,
      }),
  });

  const data = leaderboardQ.data;
  const entries = data?.entries ?? [];
  const awards = data?.awards;

  return (
    <RoleGuard allow={(r) => !isClientRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Leaderboard"
          subtitle={data?.period?.month ? `Periode ${data.period.month}` : undefined}
          showBack
        />

        <View style={styles.filterWrap}>
          <SelectModal
            placeholder="Semua Role"
            value={roleFilter}
            options={[
              { label: "Semua Role", value: "" },
              ...(data?.availableRoles ?? []).map((r) => ({
                label: r,
                value: r,
              })),
            ]}
            onSelect={setRoleFilter}
          />
        </View>

        {leaderboardQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={entries}
            keyExtractor={(item) => item.userId}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={leaderboardQ.isRefetching}
                onRefresh={() => {
                  leaderboardQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            ListHeaderComponent={
              awards ? (
                <Card style={styles.awardsCard}>
                  <View style={styles.awardHead}>
                    <Award size={18} color={colors.warning} />
                    <Text style={[styles.secTitle, { color: colors.text }]}>
                      Sorotan Penghargaan
                    </Text>
                  </View>
                  <View style={styles.awardGrid}>
                    {[
                      ["Most Punctual", awards.mostPunctual?.name],
                      ["Heavy Lifter", awards.heavyLifter?.name],
                      ["Top Finisher", awards.topFinisher?.name],
                      ["Early Bird", awards.earlyBird?.name],
                    ]
                      .filter(([, n]) => Boolean(n))
                      .map(([label, name]) => (
                        <View
                          key={String(label)}
                          style={[
                            styles.awardChip,
                            { backgroundColor: colors.elevated },
                          ]}
                        >
                          <Text
                            style={[styles.awardLbl, { color: colors.textMuted }]}
                          >
                            {label}
                          </Text>
                          <Text
                            style={[styles.awardName, { color: colors.text }]}
                          >
                            {name}
                          </Text>
                        </View>
                      ))}
                  </View>
                </Card>
              ) : undefined
            }
            renderItem={({ item, index }) => {
              const isMe = item.userId === user?.id;
              return (
                <Card
                  style={[
                    styles.card,
                    isMe && {
                      borderColor: colors.brand,
                      backgroundColor: colors.brandSoft,
                    },
                  ]}
                >
                  <View style={styles.row}>
                    <Text style={[styles.rank, { color: colors.brand }]}>
                      #{index + 1}
                    </Text>
                    <Avatar
                      name={item.name}
                      imageUrl={item.avatarUrl}
                      size={38}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.name, { color: colors.text }]}>
                          {item.name}
                        </Text>
                        {isMe ? <Badge label="Anda" tone="brand" /> : null}
                      </View>
                      <Text style={[styles.meta, { color: colors.textMuted }]}>
                        {item.role} • {item.totalDone} task selesai • On-time{" "}
                        {Math.round(item.onTimeRate)}%
                      </Text>
                    </View>
                  </View>
                </Card>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title="Belum ada data leaderboard"
                icon={<Trophy size={24} color={colors.textMuted} />}
              />
            }
          />
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  filterWrap: { paddingHorizontal: 16, paddingTop: 12 },
  list: { padding: 16, paddingTop: 4, gap: 10 },
  awardsCard: { marginBottom: 4 },
  awardHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  secTitle: { fontSize: 15, fontWeight: "700" },
  awardGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  awardChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, minWidth: "47%" },
  awardLbl: { fontSize: 10, fontWeight: "600" },
  awardName: { fontSize: 13, fontWeight: "700", marginTop: 2 },
  card: { padding: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rank: { fontSize: 16, fontWeight: "800", width: 28 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 14, fontWeight: "700" },
  meta: { fontSize: 11, marginTop: 2 },
});
