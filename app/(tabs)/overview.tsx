import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Plus,
} from "lucide-react-native";
import { dashboardApi, invoicesApi, projectsApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { isAdminRole, isCreativeDirectorRole } from "@/utils/roles";
import { formatDate, formatRupiah } from "@/utils/formatters";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function OverviewScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const isCD = isCreativeDirectorRole(user?.role);

  const summaryQ = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: dashboardApi.getSummary,
  });

  const projectsQ = useQuery({
    queryKey: ["overview-projects"],
    queryFn: () => projectsApi.getAll({ excludeCompleted: true }),
  });

  const invoicesQ = useQuery({
    queryKey: ["overview-invoices"],
    queryFn: () => invoicesApi.getPaginated({ page: 1, limit: 5 }),
  });

  const isRefreshing =
    summaryQ.isRefetching || projectsQ.isRefetching || invoicesQ.isRefetching;

  const handleRefresh = () => {
    summaryQ.refetch();
    projectsQ.refetch();
    invoicesQ.refetch();
  };

  const summary = summaryQ.data;
  const activeProjects = (projectsQ.data ?? []).slice(0, 6);
  const recentInvoices = invoicesQ.data?.data ?? [];

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isCreativeDirectorRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Overview"
          subtitle="Ringkasan performa agency"
          rightSlot={
            isCD ? (
              <Button
                title="Proyek"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={() => router.push("/projects/new" as never)}
              />
            ) : null
          }
        />

        {summaryQ.isLoading ? (
          <LoadingState />
        ) : (
          <ScreenContainer
            scroll
            edges={[]}
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
          >
            <View style={styles.kpiGrid}>
              <Card style={styles.kpiCard}>
                <View
                  style={[styles.kpiIcon, { backgroundColor: colors.brandSoft }]}
                >
                  <BriefcaseBusiness size={18} color={colors.brand} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                  Proyek Aktif
                </Text>
                <Text style={[styles.kpiVal, { color: colors.text }]}>
                  {summary?.activeProjects ?? 0} / {summary?.totalProjects ?? 0}
                </Text>
              </Card>

              <Card style={styles.kpiCard}>
                <View
                  style={[
                    styles.kpiIcon,
                    { backgroundColor: colors.successSoft },
                  ]}
                >
                  <CheckCircle2 size={18} color={colors.success} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                  Task Selesai
                </Text>
                <Text style={[styles.kpiVal, { color: colors.text }]}>
                  {summary?.tasksCompleted ?? 0}
                </Text>
              </Card>

              <Card style={styles.kpiCard}>
                <View
                  style={[
                    styles.kpiIcon,
                    { backgroundColor: colors.warningSoft },
                  ]}
                >
                  <Clock3 size={18} color={colors.warning} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                  Deadline Dekat
                </Text>
                <Text style={[styles.kpiVal, { color: colors.text }]}>
                  {summary?.tasksDueSoon ?? 0}
                </Text>
              </Card>

              <Card style={styles.kpiCard}>
                <View
                  style={[styles.kpiIcon, { backgroundColor: colors.infoSoft }]}
                >
                  <CircleDollarSign size={18} color={colors.info} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                  Pendapatan Lunas
                </Text>
                <Text
                  style={[styles.kpiValSmall, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatRupiah(summary?.paidRevenue ?? 0)}
                </Text>
              </Card>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Proyek Berjalan
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/projects")}>
                <Text style={[styles.link, { color: colors.brand }]}>
                  Lihat Semua
                </Text>
              </Pressable>
            </View>

            <Card padded={false} style={styles.sectionCard}>
              {activeProjects.length === 0 ? (
                <EmptyState title="Tidak ada proyek aktif" />
              ) : (
                activeProjects.map((p, idx) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push(`/projects/${p.id}` as never)}
                    style={[
                      styles.row,
                      idx < activeProjects.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.rowMain}>
                      <Text
                        style={[styles.rowTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {p.name}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        {p.client?.name || "Internal"} • {p.service}
                      </Text>
                      <View
                        style={[
                          styles.progressBg,
                          { backgroundColor: colors.elevated },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              backgroundColor: colors.brand,
                              width: `${Math.min(100, Math.max(0, p.progress || 0))}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                    <View style={styles.rowRight}>
                      <StatusBadge status={p.status} />
                      <Text
                        style={[styles.progressPct, { color: colors.textMuted }]}
                      >
                        {p.progress ?? 0}%
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </Card>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Invoice / WO Terbaru
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/invoices")}>
                <Text style={[styles.link, { color: colors.brand }]}>
                  Lihat Semua
                </Text>
              </Pressable>
            </View>

            <Card padded={false}>
              {recentInvoices.length === 0 ? (
                <EmptyState title="Belum ada invoice" />
              ) : (
                recentInvoices.map((inv, idx) => (
                  <View
                    key={inv.id}
                    style={[
                      styles.row,
                      idx < recentInvoices.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.rowMain}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>
                        {inv.invoiceNumber}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        {inv.client?.name || "Klien"} • {formatDate(inv.createdAt)}
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={[styles.amountText, { color: colors.text }]}>
                        {formatRupiah(inv.amount)}
                      </Text>
                      <StatusBadge status={inv.status} />
                    </View>
                  </View>
                ))
              )}
            </Card>
          </ScreenContainer>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  kpiCard: {
    width: "48%",
    flexGrow: 1,
    padding: 14,
  },
  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  kpiLabel: { fontSize: 11, fontWeight: "600", marginBottom: 4 },
  kpiVal: { fontSize: 20, fontWeight: "800" },
  kpiValSmall: { fontSize: 15, fontWeight: "800" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  link: { fontSize: 13, fontWeight: "600" },
  sectionCard: { marginBottom: 20 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: 10,
  },
  rowMain: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowSub: { fontSize: 12, marginTop: 2 },
  rowRight: { alignItems: "flex-end", gap: 4 },
  progressBg: {
    height: 5,
    borderRadius: 3,
    marginTop: 8,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  progressPct: { fontSize: 11, fontWeight: "600" },
  amountText: { fontSize: 13, fontWeight: "700" },
});
