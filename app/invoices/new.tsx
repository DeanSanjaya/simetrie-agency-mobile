import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react-native";
import {
  clientsApi,
  couponsApi,
  getApiErrorMessage,
  invoicesApi,
  servicesApi,
} from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatRupiah } from "@/utils/formatters";
import { isAdminRole, isMarketingRole } from "@/utils/roles";
import type { DocumentType } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SelectModal } from "@/components/ui/SelectModal";
import { Button } from "@/components/ui/Button";

interface LineItem {
  serviceName: string;
  description: string;
  quantity: string;
  unitPrice: number;
}

export default function NewInvoiceScreen() {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [documentType, setDocumentType] = useState<DocumentType>("invoice");
  const [clientId, setClientId] = useState("");
  const [couponId, setCouponId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [taxPercent, setTaxPercent] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { serviceName: "", description: "", quantity: "1", unitPrice: 0 },
  ]);

  const clientsQ = useQuery({
    queryKey: ["clients-all"],
    queryFn: () => clientsApi.getAll(),
  });
  const servicesQ = useQuery({
    queryKey: ["services-all"],
    queryFn: servicesApi.getAll,
  });
  const couponsQ = useQuery({
    queryKey: ["client-available-coupons", clientId],
    queryFn: () => couponsApi.getIssued({ clientId, available: true }),
    enabled: Boolean(clientId),
  });

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
        0,
      ),
    [items],
  );

  const selectedCoupon = (couponsQ.data ?? []).find(
    (c) => String(c.id) === couponId,
  );

  const discountAmount = useMemo(() => {
    if (!selectedCoupon) return 0;
    if (subtotal < Number(selectedCoupon.minTransaction || 0)) return 0;
    if (selectedCoupon.discountType === "percent") {
      return Math.round((subtotal * Number(selectedCoupon.discountValue)) / 100);
    }
    return Math.min(subtotal, Number(selectedCoupon.discountValue));
  }, [selectedCoupon, subtotal]);

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxPct = Number(taxPercent) || 0;
  const taxAmount = Math.round((afterDiscount * taxPct) / 100);
  const totalAmount = afterDiscount + taxAmount;

  const createMutation = useMutation({
    mutationFn: () => {
      if (!clientId) throw new Error("Pilih klien terlebih dahulu.");
      if (items.some((i) => !i.serviceName.trim() || i.unitPrice <= 0)) {
        throw new Error("Lengkapi nama layanan dan harga pada setiap item.");
      }

      return invoicesApi.create({
        documentType,
        clientId,
        dueDate: dueDate.trim() || null,
        notes: notes.trim() || undefined,
        couponId: selectedCoupon ? selectedCoupon.id : null,
        couponCode: selectedCoupon ? selectedCoupon.code : null,
        discountType: selectedCoupon ? selectedCoupon.discountType : "none",
        discountValue: selectedCoupon ? selectedCoupon.discountValue : 0,
        discountAmount,
        taxPercent: taxPct,
        taxAmount,
        subtotal,
        amount: totalAmount,
        items: items.map((it) => ({
          serviceName: it.serviceName.trim(),
          description: it.description.trim() || undefined,
          quantity: Math.max(1, Number(it.quantity) || 1),
          unitPrice: it.unitPrice,
          subtotal: Math.max(1, Number(it.quantity) || 1) * it.unitPrice,
        })),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["invoices-summary"] });
      showToast("Invoice / Work Order berhasil diterbitkan.", "success");
      router.back();
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isMarketingRole(r)}>
      <ScreenContainer>
        <AppHeader title="Buat Invoice / WO" showBack />
        <ScreenContainer scroll keyboardAware edges={[]}>
          <Card style={styles.card}>
            <SelectModal
              label="Jenis Dokumen"
              value={documentType}
              searchable={false}
              options={[
                { label: "Invoice", value: "invoice" },
                { label: "Work Order (WO)", value: "work_order" },
              ]}
              onSelect={(v) => setDocumentType(v as DocumentType)}
            />

            <SelectModal
              label="Klien"
              placeholder="Pilih klien..."
              value={clientId}
              options={(clientsQ.data ?? []).map((c) => ({
                label: c.name,
                value: c.id,
                subtitle: c.contactName,
              }))}
              onSelect={(v) => {
                setClientId(v);
                setCouponId("");
              }}
            />

            {clientId && (couponsQ.data?.length ?? 0) > 0 ? (
              <SelectModal
                label="Kupon Klien (Opsional)"
                placeholder="Tanpa kupon"
                value={couponId}
                options={[
                  { label: "Tanpa Kupon", value: "" },
                  ...(couponsQ.data ?? []).map((c) => ({
                    label: `${c.code} (${c.title})`,
                    value: String(c.id),
                    subtitle: `Min. ${formatRupiah(c.minTransaction)}`,
                  })),
                ]}
                onSelect={setCouponId}
              />
            ) : null}

            <Input
              label="Jatuh Tempo (YYYY-MM-DD)"
              placeholder="2026-12-31"
              value={dueDate}
              onChangeText={setDueDate}
            />
          </Card>

          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Item Layanan
              </Text>
              <Pressable
                onPress={() =>
                  setItems((prev) => [
                    ...prev,
                    { serviceName: "", description: "", quantity: "1", unitPrice: 0 },
                  ])
                }
                style={[styles.addBtn, { backgroundColor: colors.brandSoft }]}
              >
                <Plus size={14} color={colors.brand} />
                <Text style={[styles.addBtnText, { color: colors.brand }]}>
                  Tambah Item
                </Text>
              </Pressable>
            </View>

            {items.map((item, idx) => (
              <View
                key={idx}
                style={[
                  styles.itemBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemIdx, { color: colors.textMuted }]}>
                    Item #{idx + 1}
                  </Text>
                  {items.length > 1 ? (
                    <Pressable
                      onPress={() =>
                        setItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  ) : null}
                </View>

                <SelectModal
                  label="Layanan"
                  placeholder="Pilih layanan..."
                  value={item.serviceName}
                  options={(servicesQ.data ?? []).map((s) => ({
                    label: s.name,
                    value: s.name,
                  }))}
                  onSelect={(val) =>
                    setItems((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, serviceName: val } : row,
                      ),
                    )
                  }
                />

                <Input
                  label="Deskripsi Item (Opsional)"
                  value={item.description}
                  onChangeText={(txt) =>
                    setItems((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, description: txt } : row,
                      ),
                    )
                  }
                />

                <View style={styles.qtyPriceRow}>
                  <Input
                    label="Qty"
                    keyboardType="numeric"
                    value={item.quantity}
                    onChangeText={(txt) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: txt } : row,
                        ),
                      )
                    }
                    containerStyle={{ width: 80, marginBottom: 0 }}
                  />
                  <CurrencyInput
                    label="Harga Satuan (Rp)"
                    value={item.unitPrice}
                    onChangeValue={(val) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, unitPrice: val } : row,
                        ),
                      )
                    }
                    containerStyle={{ flex: 1, marginBottom: 0 }}
                  />
                </View>
              </View>
            ))}
          </Card>

          <Card style={styles.card}>
            <Input
              label="Pajak (%)"
              keyboardType="numeric"
              value={taxPercent}
              onChangeText={setTaxPercent}
            />
            <Input
              label="Catatan (Opsional)"
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            <View style={[styles.summaryBox, { borderTopColor: colors.border }]}>
              <View style={styles.sumLine}>
                <Text style={[styles.sumLabel, { color: colors.textMuted }]}>
                  Subtotal
                </Text>
                <Text style={[styles.sumVal, { color: colors.text }]}>
                  {formatRupiah(subtotal)}
                </Text>
              </View>
              {discountAmount > 0 ? (
                <View style={styles.sumLine}>
                  <Text style={[styles.sumLabel, { color: colors.success }]}>
                    Diskon Kupon
                  </Text>
                  <Text style={[styles.sumVal, { color: colors.success }]}>
                    - {formatRupiah(discountAmount)}
                  </Text>
                </View>
              ) : null}
              {taxAmount > 0 ? (
                <View style={styles.sumLine}>
                  <Text style={[styles.sumLabel, { color: colors.textMuted }]}>
                    Pajak ({taxPct}%)
                  </Text>
                  <Text style={[styles.sumVal, { color: colors.text }]}>
                    {formatRupiah(taxAmount)}
                  </Text>
                </View>
              ) : null}
              <View style={styles.sumLine}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>
                  TOTAL
                </Text>
                <Text style={[styles.totalVal, { color: colors.brand }]}>
                  {formatRupiah(totalAmount)}
                </Text>
              </View>
            </View>
          </Card>

          <Button
            title="Terbitkan Invoice / WO"
            loading={createMutation.isPending}
            onPress={() => createMutation.mutate()}
            fullWidth
            size="lg"
          />
        </ScreenContainer>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: "600" },
  itemBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  itemIdx: { fontSize: 12, fontWeight: "700" },
  qtyPriceRow: { flexDirection: "row", gap: 10 },
  summaryBox: { borderTopWidth: 1, paddingTop: 12, gap: 6 },
  sumLine: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontSize: 13 },
  sumVal: { fontSize: 13, fontWeight: "600" },
  totalLabel: { fontSize: 15, fontWeight: "800", marginTop: 4 },
  totalVal: { fontSize: 17, fontWeight: "800", marginTop: 4 },
});
