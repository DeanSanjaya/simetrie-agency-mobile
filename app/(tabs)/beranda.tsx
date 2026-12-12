import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  MessageCircle,
  Ticket,
} from "lucide-react-native";
import { couponsApi, invoicesApi, projectsApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isClientRole } from "@/utils/roles";
import { formatDate, formatRupiah } from "@/utils/formatters";
import { openSafeUrl } from "@/utils/safeLinking";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar, StatusBadge } from "@/components/ui/Badges";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ClientBerandaScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);

  const projectsQ = useQuery({
    queryKey: ["client-projects"],
    queryFn: () => projectsApi.getAll(),
  });

  const invoicesQ = useQuery({
    queryKey: ["client-invoices"],
    queryFn: () => invoicesApi.getAll(),
  });

  const couponsQ = useQuery({
    queryKey: ["my-coupons"],
    queryFn: couponsApi.getMyCoupons,
  });

  const isRefreshing =
    projectsQ.isRefetching || invoicesQ.isRefetching || couponsQ.isRefetching;

  const handleRefresh = () => {
    projectsQ.refetch();
    invoicesQ.refetch();
    couponsQ.refetch();
  };

  const projects = projectsQ.data ?? [];
  const invoices = invoicesQ.data ?? [];
  const coupons = couponsQ.data ?? [];

  const activeProjects = projects.filter((p) => p.status !== "Completed");
  const completedCount = projects.filter((p) => p.status === "Completed").length;
  const unpaidTotal = invoices
    .filter((i) => i.status !== "Paid")
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const handleClaimWa = async (waNumber?: string | null, code?: string) => {
    if (!waNumber) return;
    const cleaned = waNumber.replace(/\D/g, "");
    const text = encodeURIComponent(
      `Halo Admin, saya ingin menggunakan kupon ${code || ""} untuk transaksi berikutnya.`,
    );
    const ok = await openSafeUrl(`https://wa.me/${cleaned}?text=${text}`);
    if (!ok) {
      showToast("Gagal membuka tautan WhatsApp.", "error");
    }
  };

  return (
    <RoleGuard allow={isClientRole}>
      <ScreenContainer>
        <AppHeader
          title={`Halo, ${user?.name || "Klien"}`}
          subtitle="Portal Klien"
        />

        {projectsQ.isLoading ? (
          <LoadingState />
        ) : (
          <ScreenContainer
            scroll
            edges={[]}
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
          >
            <Card style={styles.heroCard}>
              <View style={styles.heroRow}>
                <Avatar
                  name={user?.name}
                  imageUrl={user?.logoUrl || user?.avatarUrl}
                  size={48}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroTitle, { color: colors.text }]}>
                    Selamat Datang, {user?.name || "Klien"}
                  </Text>
                  <Text style={[styles.heroSub, { color: colors.textMuted }]}>
                    Pantau progres proyek, tagihan, dan kupon reward Anda di Simetrie.
                  </Text>
                </View>
              </View>
            </Card>

            <View style={styles.statsRow}>
              <Card style={styles.statCard}>
                <BriefcaseBusiness size={18} color={colors.brand} />
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {activeProjects.length}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Proyek Aktif
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {completedCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Selesai
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <CircleDollarSign size={18} color={colors.warning} />
                <Text
                  style={[styles.statValSmall, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatRupiah(unpaidTotal)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Tagihan Aktif
                </Text>
              </Card>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Kupon & Reward Saya ({coupons.length})
            </Text>
            <Card padded={false} style={styles.sectionCard}>
              {coupons.length === 0 ? (
                <EmptyState
                  title="Belum ada kupon"
                  description="Berikan rating pada Work Order yang selesai untuk mendapatkan kupon reward!"
                  icon={<Ticket size={24} color={colors.textMuted} />}
                />
              ) : (
                coupons.map((c, idx) => (
                  <View
                    key={c.id}
                    style={[
                      styles.couponRow,
                      idx < coupons.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.couponHead}>
                      <Text style={[styles.couponCode, { color: colors.brand }]}>
                        {c.code}
                      </Text>
                      <StatusBadge status={c.status} />
                    </View>
                    <Text style={[styles.couponTitle, { color: colors.text }]}>
                      {c.title} —{" "}
                      {c.discountType === "percent"
                        ? `${c.discountValue}%`
                        : formatRupiah(c.discountValue)}
                    </Text>
                    <Text
                      style={[styles.couponMeta, { color: colors.textMuted }]}
                    >
                      Min. Transaksi: {formatRupiah(c.minTransaction)} •
                      Berlaku s/d: {formatDate(c.expiresAt)}
                    </Text>
                    {c.status === "Available" && c.whatsappNumber ? (
                      <Pressable
                        onPress={() => handleClaimWa(c.whatsappNumber, c.code)}
                        style={[
                          styles.waBtn,
                          { backgroundColor: colors.successSoft },
                        ]}
                      >
                        <MessageCircle size={14} color={colors.success} />
                        <Text
                          style={[styles.waText, { color: colors.success }]}
                        >
                          Klaim via WhatsApp
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))
              )}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Proyek Anda
            </Text>
            <Card padded={false}>
              {projects.length === 0 ? (
                <EmptyState title="Belum ada proyek" />
              ) : (
                projects.slice(0, 6).map((p, idx) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push(`/projects/${p.id}` as never)}
                    style={[
                      styles.projRow,
                      idx < Math.min(projects.length, 6) - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.projTitle, { color: colors.text }]}>
                        {p.name}
                      </Text>
                      <Text
                        style={[styles.couponMeta, { color: colors.textMuted }]}
                      >
                        {p.service} • Progress {p.progress}%
                      </Text>
                    </View>
                    <StatusBadge status={p.status} />
                  </Pressable>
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
  heroCard: { marginBottom: 14, padding: 14 },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroTitle: { fontSize: 16, fontWeight: "700" },
  heroSub: { fontSize: 12, marginTop: 2, lineHeight: 17 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: { flex: 1, padding: 12, gap: 6 },
  statVal: { fontSize: 20, fontWeight: "800" },
  statValSmall: { fontSize: 13, fontWeight: "800" },
  statLabel: { fontSize: 11, fontWeight: "600" },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginBottom: 10 },
  sectionCard: { marginBottom: 20 },
  couponRow: { padding: 14 },
  couponHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  couponCode: { fontSize: 14, fontWeight: "800", letterSpacing: 0.5 },
  couponTitle: { fontSize: 13, fontWeight: "600" },
  couponMeta: { fontSize: 11, marginTop: 3 },
  waBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  waText: { fontSize: 12, fontWeight: "600" },
  projRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: 10,
  },
  projTitle: { fontSize: 14, fontWeight: "700" },
});
