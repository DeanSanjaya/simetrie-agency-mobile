import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Download,
  FolderPlus,
  Plus,
  ReceiptText,
  Search,
  Star,
} from "lucide-react-native";
import { getApiErrorMessage, invoicesApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, formatRupiah } from "@/utils/formatters";
import { exportAndShareInvoicePdf } from "@/utils/pdfTemplates/invoicePdf";
import {
  isAdminRole,
  isClientRole,
  isCreativeDirectorRole,
  isMarketingRole,
} from "@/utils/roles";
import type { Invoice } from "@/types";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badges";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { WoRatingModal } from "@/components/ratings/WoRatingModal";

export default function InvoicesScreen() {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);

  const isClient = isClientRole(user?.role);
  const canManage = isAdminRole(user?.role) || isMarketingRole(user?.role);
  const canCreateProject = isCreativeDirectorRole(user?.role);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingInvoice, setRatingInvoice] = useState<Invoice | null>(null);

  const summaryQ = useQuery({
    queryKey: ["invoices-summary"],
    queryFn: invoicesApi.getSummary,
  });

  const invoicesQ = useQuery({
    queryKey: ["invoices", debouncedSearch, statusFilter],
    queryFn: () =>
      invoicesApi.getPaginated({
        page: 1,
        limit: 50,
        q: debouncedSearch.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      }),
  });

  const markPaidMutation = useMutation({
    mutationFn: (id: string) => invoicesApi.markPaid(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["invoices-summary"] });
      showToast("Invoice ditandai lunas.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const handleExportPdf = async (inv: Invoice) => {
    try {
      await exportAndShareInvoicePdf(inv);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal membuat PDF."), "error");
    }
  };

  const invoices = invoicesQ.data?.data ?? [];
  const summary = summaryQ.data;

  return (
    <ScreenContainer>
      <AppHeader
        title={isClient ? "Tagihan Saya" : "Invoices / Work Order"}
        subtitle={`${invoicesQ.data?.meta?.total ?? invoices.length} dokumen`}
        rightSlot={
          canManage ? (
            <Button
              title="Buat"
              size="sm"
              icon={<Plus size={14} color="#ffffff" />}
              onPress={() => router.push("/invoices/new" as never)}
            />
          ) : null
        }
      />

      <View style={styles.toolbar}>
        {summary ? (
          <View style={styles.summaryRow}>
            <Card style={styles.sumCard}>
              <Text style={[styles.sumLabel, { color: colors.textMuted }]}>
                Total
              </Text>
              <Text style={[styles.sumVal, { color: colors.text }]} numberOfLines={1}>
                {formatRupiah(summary.total)}
              </Text>
            </Card>
            <Card style={styles.sumCard}>
              <Text style={[styles.sumLabel, { color: colors.textMuted }]}>
                Lunas
              </Text>
              <Text style={[styles.sumVal, { color: colors.success }]} numberOfLines={1}>
                {formatRupiah(summary.paid)}
              </Text>
            </Card>
            <Card style={styles.sumCard}>
              <Text style={[styles.sumLabel, { color: colors.textMuted }]}>
                Pending
              </Text>
              <Text style={[styles.sumVal, { color: colors.warning }]} numberOfLines={1}>
                {formatRupiah(summary.pending)}
              </Text>
            </Card>
          </View>
        ) : null}

        <Input
          placeholder="Cari nomor invoice atau klien..."
          value={search}
          onChangeText={setSearch}
          containerStyle={styles.searchBox}
          rightElement={<Search size={16} color={colors.textMuted} />}
        />

        <View style={styles.filterRow}>
          {["all", "Paid", "Pending", "Overdue"].map((st) => {
            const active = statusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => setStatusFilter(st)}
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
                  {st === "all" ? "Semua" : st}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {invoicesQ.isLoading ? (
        <LoadingState />
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={invoicesQ.isRefetching}
              onRefresh={() => {
                invoicesQ.refetch();
                summaryQ.refetch();
              }}
              tintColor={colors.brand}
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.invNum, { color: colors.text }]}>
                    {item.invoiceNumber}
                  </Text>
                  <Text style={[styles.invSub, { color: colors.textMuted }]}>
                    {item.client?.name || "Klien"} • {formatDate(item.createdAt)}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>

              <Text style={[styles.amount, { color: colors.brand }]}>
                {formatRupiah(item.amount)}
              </Text>

              <View style={[styles.actions, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => handleExportPdf(item)}
                  style={[styles.actBtn, { backgroundColor: colors.elevated }]}
                >
                  <Download size={14} color={colors.text} />
                  <Text style={[styles.actText, { color: colors.text }]}>PDF</Text>
                </Pressable>

                {canManage && item.status !== "Paid" ? (
                  <Pressable
                    onPress={() => markPaidMutation.mutate(item.id)}
                    style={[
                      styles.actBtn,
                      { backgroundColor: colors.successSoft },
                    ]}
                  >
                    <CheckCircle2 size={14} color={colors.success} />
                    <Text style={[styles.actText, { color: colors.success }]}>
                      Tandai Lunas
                    </Text>
                  </Pressable>
                ) : null}

                {canCreateProject ? (
                  <Pressable
                    onPress={() =>
                      router.push(`/projects/new?invoiceId=${item.id}` as never)
                    }
                    style={[styles.actBtn, { backgroundColor: colors.brandSoft }]}
                  >
                    <FolderPlus size={14} color={colors.brand} />
                    <Text style={[styles.actText, { color: colors.brand }]}>
                      Buat Proyek
                    </Text>
                  </Pressable>
                ) : null}

                {isClient && !item.rating ? (
                  <Pressable
                    onPress={() => setRatingInvoice(item)}
                    style={[
                      styles.actBtn,
                      { backgroundColor: colors.warningSoft },
                    ]}
                  >
                    <Star size={14} color={colors.warning} />
                    <Text style={[styles.actText, { color: colors.warning }]}>
                      Beri Rating
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="Belum ada invoice"
              icon={<ReceiptText size={24} color={colors.textMuted} />}
            />
          }
        />
      )}

      <WoRatingModal
        invoice={ratingInvoice}
        onClose={() => setRatingInvoice(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: 16, paddingTop: 12 },
  summaryRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  sumCard: { flex: 1, padding: 10 },
  sumLabel: { fontSize: 10, fontWeight: "600" },
  sumVal: { fontSize: 12, fontWeight: "800", marginTop: 2 },
  searchBox: { marginBottom: 8 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: "600" },
  listContent: { padding: 16, paddingTop: 6, gap: 12 },
  card: { padding: 14 },
  cardHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  invNum: { fontSize: 15, fontWeight: "700" },
  invSub: { fontSize: 12, marginTop: 2 },
  amount: { fontSize: 17, fontWeight: "800", marginTop: 8 },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actText: { fontSize: 12, fontWeight: "600" },
});
