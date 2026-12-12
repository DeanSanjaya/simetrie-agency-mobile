import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  FileDown,
  RotateCcw,
} from "lucide-react-native";
import { getApiErrorMessage, walletApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatDateTime, formatRupiah } from "@/utils/formatters";
import { canAccessWallet, isAdminRole, isMarketingRole } from "@/utils/roles";
import { exportAndShareWithdrawalSlipPdf } from "@/utils/pdfTemplates/withdrawalSlipPdf";
import type { AdminWalletSummary, WalletWithdrawal } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SelectModal } from "@/components/ui/SelectModal";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

type WalletTab = "pending" | "transactions" | "withdrawals" | "admin";

export default function WalletScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);

  const isAdmin = isAdminRole(user?.role);
  const isMarketing = isMarketingRole(user?.role);

  const [tab, setTab] = useState<WalletTab>(
    isAdmin ? "admin" : isMarketing ? "withdrawals" : "pending",
  );

  // Request withdrawal modal
  const [wdOpen, setWdOpen] = useState(false);
  const [wdAmount, setWdAmount] = useState(0);
  const [wdMethod, setWdMethod] = useState("Transfer Bank");
  const [wdBank, setWdBank] = useState("Mandiri");
  const [wdAccNum, setWdAccNum] = useState(user?.mandiriAccountNumber || "");
  const [wdAccHolder, setWdAccHolder] = useState(user?.name || "");
  const [wdNotes, setWdNotes] = useState("");

  // Admin transfer modal
  const [transferTarget, setTransferTarget] =
    useState<AdminWalletSummary | null>(null);
  const [transferAmount, setTransferAmount] = useState(0);
  const [transferNotes, setTransferNotes] = useState("");

  // Admin process withdrawal modal
  const [processTarget, setProcessTarget] = useState<{
    wd: WalletWithdrawal;
    action: "approve" | "reject";
  } | null>(null);
  const [adminNotes, setAdminNotes] = useState("");

  const walletQ = useQuery({
    queryKey: ["wallet-me"],
    queryFn: walletApi.getMyWallet,
  });

  const adminWithdrawalsQ = useQuery({
    queryKey: ["wallet-admin-withdrawals"],
    queryFn: () => walletApi.getAllWithdrawals(),
    enabled: isAdmin,
  });

  const adminWalletsQ = useQuery({
    queryKey: ["wallet-admin-all"],
    queryFn: walletApi.getAllWallets,
    enabled: isAdmin,
  });

  const withdrawMutation = useMutation({
    mutationFn: () =>
      walletApi.requestWithdrawal({
        amount: wdAmount,
        paymentMethod: wdMethod,
        bankName: wdBank.trim(),
        accountNumber: wdAccNum.trim(),
        accountHolder: wdAccHolder.trim(),
        notes: wdNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setWdOpen(false);
      setWdAmount(0);
      setWdNotes("");
      qc.invalidateQueries({ queryKey: ["wallet-me"] });
      qc.invalidateQueries({ queryKey: ["wallet-admin-withdrawals"] });
      showToast("Pengajuan penarikan bonus berhasil dikirim.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const processMutation = useMutation({
    mutationFn: () =>
      walletApi.processWithdrawal(
        processTarget!.wd.id,
        processTarget!.action,
        adminNotes.trim() || undefined,
      ),
    onSuccess: () => {
      setProcessTarget(null);
      setAdminNotes("");
      qc.invalidateQueries({ queryKey: ["wallet-admin-withdrawals"] });
      qc.invalidateQueries({ queryKey: ["wallet-admin-all"] });
      qc.invalidateQueries({ queryKey: ["wallet-me"] });
      showToast("Status penarikan diperbarui.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const transferMutation = useMutation({
    mutationFn: () =>
      walletApi.transferToAdmin({
        targetUserId: transferTarget!.userId,
        amount: transferAmount,
        notes: transferNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setTransferTarget(null);
      setTransferAmount(0);
      setTransferNotes("");
      qc.invalidateQueries({ queryKey: ["wallet-admin-all"] });
      qc.invalidateQueries({ queryKey: ["wallet-me"] });
      showToast("Saldo berhasil ditransfer ke kas admin.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const reclaimMutation = useMutation({
    mutationFn: (targetUserId: string) =>
      walletApi.reclaimPendingBonus(targetUserId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wallet-admin-all"] });
      showToast("Bonus pending berhasil direklaim.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const data = walletQ.data;
  const wallet = data?.wallet;
  const available = Number(
    wallet?.availableBalance ??
      data?.marketingSummary?.availableMarketingBonus ??
      wallet?.balance ??
      0,
  );
  const pendingBonusTotal = Number(wallet?.pendingBonusTotal ?? 0);

  const tabs: Array<{ key: WalletTab; label: string; visible: boolean }> = [
    { key: "admin", label: "Panel Admin", visible: isAdmin },
    { key: "pending", label: "Pending", visible: !isMarketing },
    { key: "transactions", label: "Riwayat", visible: true },
    { key: "withdrawals", label: "Penarikan", visible: true },
  ];

  return (
    <RoleGuard allow={canAccessWallet}>
      <ScreenContainer>
        <AppHeader
          title={isAdmin ? "Dompet Kas Admin" : "Dompet Bonus"}
          rightSlot={
            <Button
              title={isAdmin ? "Tarik Kas" : "Cairkan"}
              size="sm"
              disabled={available <= 0}
              icon={<Banknote size={14} color="#ffffff" />}
              onPress={() => {
                setWdAmount(available);
                setWdOpen(true);
              }}
            />
          }
        />

        {walletQ.isLoading ? (
          <LoadingState />
        ) : (
          <ScreenContainer
            scroll
            edges={[]}
            refreshing={walletQ.isRefetching}
            onRefresh={() => {
              walletQ.refetch();
              if (isAdmin) {
                adminWithdrawalsQ.refetch();
                adminWalletsQ.refetch();
              }
            }}
          >
            <Card style={[styles.balanceCard, { backgroundColor: colors.brand }]}>
              <Text style={styles.balanceLabel}>
                {isAdmin ? "Saldo Kas Admin" : "Bonus Bisa Dicairkan"}
              </Text>
              <Text style={styles.balanceVal}>{formatRupiah(available)}</Text>
              <View style={styles.balanceSubRow}>
                <Text style={styles.balanceSub}>
                  Belum Cair: {formatRupiah(pendingBonusTotal)}
                </Text>
                <Text style={styles.balanceSub}>
                  Total Masuk: {formatRupiah(data?.totalIncome ?? 0)}
                </Text>
              </View>
              <View style={styles.withdrawActionWrap}>
                <Button
                  title={isAdmin ? "Tarik Dana Kas" : "Cairkan Bonus"}
                  variant="secondary"
                  disabled={available <= 0}
                  icon={<Banknote size={15} color={colors.text} />}
                  onPress={() => {
                    setWdAmount(available);
                    setWdOpen(true);
                  }}
                  fullWidth
                />
                {available <= 0 ? (
                  <Text style={styles.withdrawHint}>
                    {isMarketing
                      ? `Target omzet Paid minimal ${formatRupiah(data?.marketingSummary?.monthlyTarget ?? 25_000_000)}/bulan belum tercapai.`
                      : "Belum ada saldo bonus tersedia untuk dicairkan."}
                  </Text>
                ) : null}
              </View>
            </Card>

            <View style={styles.tabRow}>
              {tabs
                .filter((t) => t.visible)
                .map((t) => {
                  const active = tab === t.key;
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => setTab(t.key)}
                      style={[
                        styles.tabChip,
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
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>

            {tab === "pending" ? (
              (data?.pendingBonuses ?? []).length === 0 ? (
                <EmptyState title="Tidak ada bonus pending" />
              ) : (
                <View style={styles.listGap}>
                  {(data?.pendingBonuses ?? []).map((b) => (
                    <Card key={b.id} style={styles.itemCard}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.itemTitle, { color: colors.text }]}>
                          {b.projectName}
                        </Text>
                        <StatusBadge status={b.projectStatus} />
                      </View>
                      <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                        {b.clientName || "Proyek"} • Share {b.bonusPercentage}% •
                        Progress {b.projectProgress}%
                      </Text>
                      <Text style={[styles.itemAmount, { color: colors.brand }]}>
                        {formatRupiah(b.bonusAmount)}
                      </Text>
                    </Card>
                  ))}
                </View>
              )
            ) : null}

            {tab === "transactions" ? (
              (data?.transactions ?? []).length === 0 ? (
                <EmptyState title="Belum ada transaksi" />
              ) : (
                <View style={styles.listGap}>
                  {(data?.transactions ?? []).map((tx) => (
                    <Card key={tx.id} style={styles.itemCard}>
                      <View style={styles.txRow}>
                        <View
                          style={[
                            styles.txIcon,
                            {
                              backgroundColor:
                                tx.type === "credit"
                                  ? colors.successSoft
                                  : colors.dangerSoft,
                            },
                          ]}
                        >
                          {tx.type === "credit" ? (
                            <ArrowDownLeft size={16} color={colors.success} />
                          ) : (
                            <ArrowUpRight size={16} color={colors.danger} />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.itemTitle, { color: colors.text }]}
                          >
                            {tx.description}
                          </Text>
                          <Text
                            style={[styles.itemMeta, { color: colors.textMuted }]}
                          >
                            {formatDateTime(tx.createdAt)}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.txAmt,
                            {
                              color:
                                tx.type === "credit"
                                  ? colors.success
                                  : colors.danger,
                            },
                          ]}
                        >
                          {tx.type === "credit" ? "+" : "-"}
                          {formatRupiah(tx.amount)}
                        </Text>
                      </View>
                    </Card>
                  ))}
                </View>
              )
            ) : null}

            {tab === "withdrawals" ? (
              (data?.withdrawals ?? []).length === 0 ? (
                <EmptyState title="Belum ada pengajuan penarikan" />
              ) : (
                <View style={styles.listGap}>
                  {(data?.withdrawals ?? []).map((wd) => (
                    <Card key={wd.id} style={styles.itemCard}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.itemAmount, { color: colors.text }]}>
                          {formatRupiah(wd.amount)}
                        </Text>
                        <StatusBadge status={wd.status} />
                      </View>
                      <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                        {wd.bankName} • {wd.accountNumber} a.n {wd.accountHolder}
                      </Text>
                      <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                        {formatDateTime(wd.createdAt)}
                      </Text>
                      {wd.adminNotes ? (
                        <Text
                          style={[styles.itemMeta, { color: colors.warning }]}
                        >
                          Catatan Admin: {wd.adminNotes}
                        </Text>
                      ) : null}
                      <Pressable
                        onPress={() =>
                          exportAndShareWithdrawalSlipPdf(
                            wd,
                            user?.name,
                            user?.role,
                          ).catch((err) =>
                            showToast(getApiErrorMessage(err), "error"),
                          )
                        }
                        style={[
                          styles.pdfBtn,
                          { backgroundColor: colors.elevated },
                        ]}
                      >
                        <FileDown size={14} color={colors.brand} />
                        <Text style={[styles.pdfText, { color: colors.brand }]}>
                          Export PDF Slip
                        </Text>
                      </Pressable>
                    </Card>
                  ))}
                </View>
              )
            ) : null}

            {tab === "admin" && isAdmin ? (
              <View style={styles.listGap}>
                <Text style={[styles.secTitle, { color: colors.text }]}>
                  Antrean Penarikan Tim
                </Text>
                {(adminWithdrawalsQ.data ?? []).map((wd) => (
                  <Card key={wd.id} style={styles.itemCard}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>
                        {wd.user?.name || wd.accountHolder}
                      </Text>
                      <StatusBadge status={wd.status} />
                    </View>
                    <Text style={[styles.itemAmount, { color: colors.brand }]}>
                      {formatRupiah(wd.amount)}
                    </Text>
                    <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                      {wd.bankName} {wd.accountNumber} •{" "}
                      {formatDateTime(wd.createdAt)}
                    </Text>
                    {wd.status === "Pending" ? (
                      <View style={styles.adminActions}>
                        <Button
                          title="Setujui"
                          size="sm"
                          onPress={() =>
                            setProcessTarget({ wd, action: "approve" })
                          }
                        />
                        <Button
                          title="Tolak"
                          size="sm"
                          variant="danger"
                          onPress={() =>
                            setProcessTarget({ wd, action: "reject" })
                          }
                        />
                      </View>
                    ) : null}
                  </Card>
                ))}

                <Text style={[styles.secTitle, { color: colors.text, marginTop: 8 }]}>
                  Dompet Anggota Tim
                </Text>
                {(adminWalletsQ.data ?? []).map((aw) => (
                  <Card key={aw.id} style={styles.itemCard}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>
                        {aw.user?.name || aw.userId}
                      </Text>
                      <Text style={[styles.itemMeta, { color: colors.brand }]}>
                        {aw.user?.role}
                      </Text>
                    </View>
                    <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                      Tersedia: {formatRupiah(aw.availableBalance)} • Pending:{" "}
                      {formatRupiah(aw.pendingBonusTotal)}
                    </Text>
                    <View style={styles.adminActions}>
                      {aw.availableBalance > 0 ? (
                        <Button
                          title="Transfer ke Kas"
                          size="sm"
                          variant="outline"
                          onPress={() => {
                            setTransferTarget(aw);
                            setTransferAmount(aw.availableBalance);
                          }}
                        />
                      ) : null}
                      {aw.pendingBonusTotal > 0 ? (
                        <Button
                          title="Reklaim Pending"
                          size="sm"
                          variant="secondary"
                          icon={<RotateCcw size={13} color={colors.text} />}
                          onPress={() => reclaimMutation.mutate(aw.userId)}
                        />
                      ) : null}
                    </View>
                  </Card>
                ))}
              </View>
            ) : null}
          </ScreenContainer>
        )}

        <BottomSheetModal
          visible={wdOpen}
          onClose={() => setWdOpen(false)}
          title="Ajukan Penarikan Bonus"
        >
          <CurrencyInput
            label="Nominal Penarikan (Rp)"
            value={wdAmount}
            onChangeValue={setWdAmount}
          />
          <SelectModal
            label="Metode"
            value={wdMethod}
            searchable={false}
            options={[
              { label: "Transfer Bank", value: "Transfer Bank" },
              { label: "E-Wallet", value: "E-Wallet" },
            ]}
            onSelect={setWdMethod}
          />
          <Input label="Nama Bank" value={wdBank} onChangeText={setWdBank} />
          <Input
            label="Nomor Rekening"
            keyboardType="numeric"
            value={wdAccNum}
            onChangeText={setWdAccNum}
          />
          <Input
            label="Atas Nama"
            value={wdAccHolder}
            onChangeText={setWdAccHolder}
          />
          <Input
            label="Catatan (Opsional)"
            value={wdNotes}
            onChangeText={setWdNotes}
          />
          <Button
            title="Kirim Pengajuan"
            loading={withdrawMutation.isPending}
            disabled={wdAmount <= 0 || !wdAccNum.trim() || !wdAccHolder.trim()}
            onPress={() => withdrawMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>

        <BottomSheetModal
          visible={Boolean(processTarget)}
          onClose={() => setProcessTarget(null)}
          title={
            processTarget?.action === "approve"
              ? "Setujui Penarikan"
              : "Tolak Penarikan"
          }
        >
          <Input
            label="Catatan Admin (Opsional)"
            multiline
            value={adminNotes}
            onChangeText={setAdminNotes}
          />
          <Button
            title="Konfirmasi"
            variant={processTarget?.action === "reject" ? "danger" : "primary"}
            loading={processMutation.isPending}
            onPress={() => processMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>

        <BottomSheetModal
          visible={Boolean(transferTarget)}
          onClose={() => setTransferTarget(null)}
          title={`Transfer ke Kas — ${transferTarget?.user?.name || ""}`}
        >
          <CurrencyInput
            label="Nominal (Rp)"
            value={transferAmount}
            onChangeValue={setTransferAmount}
          />
          <Input
            label="Catatan"
            value={transferNotes}
            onChangeText={setTransferNotes}
          />
          <Button
            title="Transfer Sekarang"
            loading={transferMutation.isPending}
            disabled={transferAmount <= 0}
            onPress={() => transferMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  balanceCard: { borderWidth: 0, marginBottom: 14, padding: 18 },
  balanceLabel: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "600" },
  balanceVal: { color: "#ffffff", fontSize: 26, fontWeight: "800", marginTop: 4 },
  balanceSubRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  balanceSub: { color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: "600" },
  withdrawActionWrap: { marginTop: 14, gap: 6 },
  withdrawHint: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 11,
    textAlign: "center",
  },
  tabRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabText: { fontSize: 12, fontWeight: "700" },
  listGap: { gap: 10 },
  itemCard: { padding: 14 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  itemMeta: { fontSize: 12, marginTop: 4 },
  itemAmount: { fontSize: 16, fontWeight: "800", marginTop: 6 },
  txRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  txAmt: { fontSize: 13, fontWeight: "800" },
  pdfBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 10,
  },
  pdfText: { fontSize: 12, fontWeight: "600" },
  secTitle: { fontSize: 15, fontWeight: "700", marginBottom: 4 },
  adminActions: { flexDirection: "row", gap: 8, marginTop: 10 },
});
