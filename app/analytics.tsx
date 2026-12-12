import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { analyticsApi, getApiErrorMessage } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatRupiah } from "@/utils/formatters";
import { isAdminRole, isCreativeDirectorRole } from "@/utils/roles";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";

export default function AnalyticsScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = isAdminRole(user?.role);
  const showToast = useToastStore((s) => s.showToast);

  const [months, setMonths] = useState(6);
  const [target, setTarget] = useState(0);

  const analyticsQ = useQuery({
    queryKey: ["analytics", months],
    queryFn: () => analyticsApi.getSummary({ months }),
  });

  useEffect(() => {
    if (analyticsQ.data?.monthlyTarget != null) {
      setTarget(Number(analyticsQ.data.monthlyTarget) || 0);
    }
  }, [analyticsQ.data?.monthlyTarget]);

  const targetMutation = useMutation({
    mutationFn: () => analyticsApi.updateMarketingTarget(target),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Target performa bulanan diperbarui.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const data = analyticsQ.data;
  const kpis = data?.kpis;
  const trend = data?.monthlyTrend ?? [];
  const maxTrend = Math.max(
    1,
    ...trend.map((t) => Math.max(t.grossRevenue || 0, t.invoicePaid || 0)),
  );

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isCreativeDirectorRole(r)}>
      <ScreenContainer>
        <AppHeader title="Analitik & Target" showBack />

        {analyticsQ.isLoading ? (
          <LoadingState />
        ) : (
          <ScreenContainer
            scroll
            edges={[]}
            refreshing={analyticsQ.isRefetching}
            onRefresh={() => analyticsQ.refetch()}
          >
            <View style={styles.rangeRow}>
              {[3, 6, 12].map((m) => {
                const active = months === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setMonths(m)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.brand : colors.card,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#ffffff" : colors.textSecondary },
                      ]}
                    >
                      {m} Bulan
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {kpis ? (
              <View style={styles.kpiGrid}>
                <Card style={styles.kpiCard}>
                  <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                    Invoice Lunas
                  </Text>
                  <Text style={[styles.kpiVal, { color: colors.success }]}>
                    {formatRupiah(kpis.paidInvoiceAmount)}
                  </Text>
                </Card>
                <Card style={styles.kpiCard}>
                  <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                    Invoice Pending
                  </Text>
                  <Text style={[styles.kpiVal, { color: colors.warning }]}>
                    {formatRupiah(kpis.pendingInvoiceAmount)}
                  </Text>
                </Card>
                <Card style={styles.kpiCard}>
                  <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                    Net Budget Proyek
                  </Text>
                  <Text style={[styles.kpiVal, { color: colors.brand }]}>
                    {formatRupiah(kpis.totalNetBudget)}
                  </Text>
                </Card>
                <Card style={styles.kpiCard}>
                  <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                    Bonus Terdistribusi
                  </Text>
                  <Text style={[styles.kpiVal, { color: colors.text }]}>
                    {formatRupiah(kpis.distributedBonusTotal)}
                  </Text>
                </Card>
              </View>
            ) : null}

            <Card style={styles.card}>
              <Text style={[styles.secTitle, { color: colors.text }]}>
                Target Performa Marketing Bulanan
              </Text>
              <CurrencyInput
                label="Target Omzet Bulanan (Rp)"
                value={target}
                onChangeValue={setTarget}
                editable={isAdmin}
              />
              {isAdmin ? (
                <Button
                  title="Simpan Target"
                  size="sm"
                  loading={targetMutation.isPending}
                  onPress={() => targetMutation.mutate()}
                />
              ) : null}
            </Card>

            <Card style={styles.card}>
              <Text style={[styles.secTitle, { color: colors.text }]}>
                Tren Pendapatan Bulanan
              </Text>
              <View style={{ gap: 10 }}>
                {trend.map((t) => {
                  const pct = Math.round(((t.invoicePaid || 0) / maxTrend) * 100);
                  return (
                    <View key={t.monthKey}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.barLabel, { color: colors.text }]}>
                          {t.label}
                        </Text>
                        <Text
                          style={[styles.barVal, { color: colors.textMuted }]}
                        >
                          {formatRupiah(t.invoicePaid)} ({t.projectCount} proyek)
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.barBg,
                          { backgroundColor: colors.elevated },
                        ]}
                      >
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: colors.brand,
                              width: `${Math.max(4, pct)}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={[styles.secTitle, { color: colors.text }]}>
                Breakdown Layanan
              </Text>
              <View style={{ gap: 10 }}>
                {(data?.serviceBreakdown ?? []).map((sb) => (
                  <View
                    key={sb.service}
                    style={[
                      styles.subRow,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.barLabel, { color: colors.text }]}>
                        {sb.service}
                      </Text>
                      <Text style={[styles.subMeta, { color: colors.textMuted }]}>
                        {sb.projectCount} proyek ({sb.completedCount} selesai) •
                        Avg {Math.round(sb.avgProgress)}%
                      </Text>
                    </View>
                    <Text style={[styles.barVal, { color: colors.brand }]}>
                      {formatRupiah(sb.totalNet)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={[styles.secTitle, { color: colors.text }]}>
                Performa Tim
              </Text>
              <View style={{ gap: 10 }}>
                {(data?.teamPerformance ?? []).map((tp) => (
                  <View
                    key={tp.userId}
                    style={[
                      styles.subRow,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.barLabel, { color: colors.text }]}>
                        {tp.name}
                      </Text>
                      <Text style={[styles.subMeta, { color: colors.textMuted }]}>
                        {tp.role} • {tp.doneTasks}/{tp.totalTasks} task selesai
                      </Text>
                    </View>
                    <Text style={[styles.barVal, { color: colors.success }]}>
                      {formatRupiah(tp.bonusEarned)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </ScreenContainer>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  rangeRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: "700" },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: { width: "48%", flexGrow: 1, padding: 12 },
  kpiLbl: { fontSize: 11, fontWeight: "600", marginBottom: 4 },
  kpiVal: { fontSize: 14, fontWeight: "800" },
  card: { marginBottom: 14 },
  secTitle: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  barLabel: { fontSize: 13, fontWeight: "600" },
  barVal: { fontSize: 12, fontWeight: "700" },
  barBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  subMeta: { fontSize: 11, marginTop: 2 },
});
