import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Plus, Ticket, Trash2 } from "lucide-react-native";
import { clientsApi, couponsApi, getApiErrorMessage } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatDate, formatRupiah } from "@/utils/formatters";
import { isAdminRole, isMarketingRole } from "@/utils/roles";
import type { CouponDiscountType } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Badge, StatusBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SelectModal } from "@/components/ui/SelectModal";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CouponsScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<"templates" | "issued">("templates");
  const [tplOpen, setTplOpen] = useState(false);
  const [grantOpen, setGrantOpen] = useState(false);

  // Template form
  const [name, setName] = useState("");
  const [codePrefix, setCodePrefix] = useState("PROMO");
  const [discountType, setDiscountType] =
    useState<CouponDiscountType>("percent");
  const [discountValue, setDiscountValue] = useState(10);
  const [minTransaction, setMinTransaction] = useState(0);
  const [validDays, setValidDays] = useState("30");
  const [autoReward, setAutoReward] = useState(false);
  const [waNumber, setWaNumber] = useState("");

  // Grant form
  const [grantClientId, setGrantClientId] = useState("");
  const [grantTemplateId, setGrantTemplateId] = useState("");

  const templatesQ = useQuery({
    queryKey: ["coupon-templates"],
    queryFn: couponsApi.getTemplates,
  });
  const issuedQ = useQuery({
    queryKey: ["coupon-issued"],
    queryFn: () => couponsApi.getIssued(),
  });
  const clientsQ = useQuery({
    queryKey: ["clients-all"],
    queryFn: () => clientsApi.getAll(),
  });

  const createTplMutation = useMutation({
    mutationFn: () =>
      couponsApi.createTemplate({
        name: name.trim(),
        codePrefix: codePrefix.trim().toUpperCase() || "PROMO",
        discountType,
        discountValue,
        minTransaction,
        validDays: Math.max(1, Number(validDays) || 30),
        isAutoRewardOnRating: autoReward,
        isActive: true,
        whatsappNumber: waNumber.trim() || undefined,
      }),
    onSuccess: () => {
      setTplOpen(false);
      setName("");
      qc.invalidateQueries({ queryKey: ["coupon-templates"] });
      showToast("Template kupon dibuat.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteTplMutation = useMutation({
    mutationFn: (id: number) => couponsApi.deleteTemplate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coupon-templates"] });
      showToast("Template dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const grantMutation = useMutation({
    mutationFn: () =>
      couponsApi.grantManual({
        clientId: grantClientId,
        templateId: Number(grantTemplateId),
      }),
    onSuccess: () => {
      setGrantOpen(false);
      qc.invalidateQueries({ queryKey: ["coupon-issued"] });
      showToast("Kupon berhasil diberikan ke klien.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isMarketingRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Kupon & Promo"
          rightSlot={
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Button
                title="Beri"
                size="sm"
                variant="secondary"
                icon={<Gift size={14} color={colors.text} />}
                onPress={() => setGrantOpen(true)}
              />
              <Button
                title="Template"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={() => setTplOpen(true)}
              />
            </View>
          }
        />

        <View style={styles.tabRow}>
          {(
            [
              ["templates", "Template Kupon"],
              ["issued", "Kupon Terbit"],
            ] as const
          ).map(([key, label]) => {
            const active = tab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: active ? colors.brand : colors.card,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? "#ffffff" : colors.textSecondary },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === "templates" ? (
          templatesQ.isLoading ? (
            <LoadingState />
          ) : (
            <FlatList
              data={templatesQ.data ?? []}
              keyExtractor={(i) => String(i.id)}
              contentContainerStyle={styles.list}
              refreshControl={
                <RefreshControl
                  refreshing={templatesQ.isRefetching}
                  onRefresh={() => {
                    templatesQ.refetch();
                  }}
                  tintColor={colors.brand}
                />
              }
              renderItem={({ item }) => (
                <Card style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Pressable
                      onPress={() => deleteTplMutation.mutate(item.id)}
                      hitSlop={8}
                    >
                      <Trash2 size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                  <Text style={[styles.val, { color: colors.brand }]}>
                    {item.discountType === "percent"
                      ? `Diskon ${item.discountValue}%`
                      : `Potongan ${formatRupiah(item.discountValue)}`}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    Prefix: {item.codePrefix} • Min: {formatRupiah(item.minTransaction)} •{" "}
                    {item.validDays} hari
                  </Text>
                  {item.isAutoRewardOnRating ? (
                    <Badge
                      label="Auto-Reward Rating"
                      tone="success"
                      style={{ marginTop: 8 }}
                    />
                  ) : null}
                </Card>
              )}
              ListEmptyComponent={
                <EmptyState
                  title="Belum ada template kupon"
                  icon={<Ticket size={24} color={colors.textMuted} />}
                />
              }
            />
          )
        ) : issuedQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={issuedQ.data ?? []}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={issuedQ.isRefetching}
                onRefresh={() => {
                  issuedQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            renderItem={({ item }) => (
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.code, { color: colors.brand }]}>
                    {item.code}
                  </Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={[styles.title, { color: colors.text }]}>
                  {item.client?.name || "Klien"} — {item.title}
                </Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  Berlaku s/d {formatDate(item.expiresAt)}
                </Text>
              </Card>
            )}
            ListEmptyComponent={<EmptyState title="Belum ada kupon terbit" />}
          />
        )}

        <BottomSheetModal
          visible={tplOpen}
          onClose={() => setTplOpen(false)}
          title="Buat Template Kupon"
        >
          <Input label="Nama Kupon" value={name} onChangeText={setName} />
          <Input
            label="Kode Prefix"
            autoCapitalize="characters"
            value={codePrefix}
            onChangeText={setCodePrefix}
          />
          <SelectModal
            label="Tipe Diskon"
            value={discountType}
            searchable={false}
            options={[
              { label: "Persentase (%)", value: "percent" },
              { label: "Nominal Tetap (Rp)", value: "fixed" },
            ]}
            onSelect={(v) => setDiscountType(v as CouponDiscountType)}
          />
          {discountType === "percent" ? (
            <Input
              label="Persentase Diskon (%)"
              keyboardType="numeric"
              value={String(discountValue)}
              onChangeText={(t) => setDiscountValue(Number(t) || 0)}
            />
          ) : (
            <CurrencyInput
              label="Nominal Potongan (Rp)"
              value={discountValue}
              onChangeValue={setDiscountValue}
            />
          )}
          <CurrencyInput
            label="Minimum Transaksi (Rp)"
            value={minTransaction}
            onChangeValue={setMinTransaction}
          />
          <Input
            label="Masa Berlaku (Hari)"
            keyboardType="numeric"
            value={validDays}
            onChangeText={setValidDays}
          />
          <Input
            label="No. WhatsApp Klaim (Opsional)"
            keyboardType="phone-pad"
            value={waNumber}
            onChangeText={setWaNumber}
          />
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.text }]}>
              Auto-Reward saat Klien Beri Rating
            </Text>
            <Switch
              value={autoReward}
              onValueChange={setAutoReward}
              trackColor={{ false: colors.border, true: colors.brand }}
              thumbColor="#ffffff"
            />
          </View>
          <Button
            title="Simpan Template"
            loading={createTplMutation.isPending}
            disabled={!name.trim()}
            onPress={() => createTplMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>

        <BottomSheetModal
          visible={grantOpen}
          onClose={() => setGrantOpen(false)}
          title="Berikan Kupon ke Klien"
        >
          <SelectModal
            label="Pilih Klien"
            value={grantClientId}
            options={(clientsQ.data ?? []).map((c) => ({
              label: c.name,
              value: c.id,
            }))}
            onSelect={setGrantClientId}
          />
          <SelectModal
            label="Pilih Template Kupon"
            value={grantTemplateId}
            options={(templatesQ.data ?? []).map((t) => ({
              label: t.name,
              value: String(t.id),
            }))}
            onSelect={setGrantTemplateId}
          />
          <Button
            title="Kirim Kupon"
            loading={grantMutation.isPending}
            disabled={!grantClientId || !grantTemplateId}
            onPress={() => grantMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: "row", gap: 8, padding: 16, paddingBottom: 8 },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  tabText: { fontSize: 13, fontWeight: "700" },
  list: { padding: 16, paddingTop: 6, gap: 12 },
  card: { padding: 14 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  title: { fontSize: 14, fontWeight: "700", flex: 1 },
  code: { fontSize: 14, fontWeight: "800" },
  val: { fontSize: 15, fontWeight: "800", marginTop: 4 },
  meta: { fontSize: 12, marginTop: 4 },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  switchLabel: { fontSize: 13, fontWeight: "600", flex: 1, marginRight: 8 },
});
