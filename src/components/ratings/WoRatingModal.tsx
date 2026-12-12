import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react-native";
import { getApiErrorMessage, ratingsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import type { Invoice } from "@/types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

const CRITERIA = [
  { key: "communication", label: "Komunikasi Tim" },
  { key: "price", label: "Kesesuaian Harga" },
  { key: "timeliness", label: "Ketepatan Waktu" },
  { key: "graphicQuality", label: "Kualitas Desain Grafis" },
  { key: "videoQuality", label: "Kualitas Video" },
  { key: "pmPerformance", label: "Performa Project Manager" },
  { key: "overall", label: "Kepuasan Keseluruhan" },
] as const;

type CriteriaKey = (typeof CRITERIA)[number]["key"];

export function WoRatingModal({
  invoice,
  onClose,
}: {
  invoice: Invoice | null;
  onClose: () => void;
}) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [scores, setScores] = useState<Record<CriteriaKey, number>>({
    communication: 5,
    price: 5,
    timeliness: 5,
    graphicQuality: 5,
    videoQuality: 5,
    pmPerformance: 5,
    overall: 5,
  });
  const [comment, setComment] = useState("");

  const submitMutation = useMutation({
    mutationFn: () =>
      ratingsApi.submit({
        invoiceId: invoice!.id,
        ...scores,
        comment: comment.trim(),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["client-invoices"] });
      qc.invalidateQueries({ queryKey: ["my-coupons"] });
      qc.invalidateQueries({ queryKey: ["ratings"] });
      setComment("");
      onClose();
      showToast("Terima kasih! Rating berhasil dikirim.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <BottomSheetModal
      visible={Boolean(invoice)}
      onClose={onClose}
      title={`Beri Rating — ${invoice?.invoiceNumber || ""}`}
    >
      <Text style={[styles.intro, { color: colors.textMuted }]}>
        Penilaian Anda membantu kami meningkatkan kualitas layanan dan berkesempatan mendapat kupon reward.
      </Text>

      <View style={styles.list}>
        {CRITERIA.map((c) => (
          <View key={c.key} style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]}>{c.label}</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((n) => {
                const filled = n <= scores[c.key];
                return (
                  <Pressable
                    key={n}
                    onPress={() =>
                      setScores((prev) => ({ ...prev, [c.key]: n }))
                    }
                    hitSlop={4}
                  >
                    <Star
                      size={22}
                      color={filled ? "#f59e0b" : colors.border}
                      fill={filled ? "#f59e0b" : "transparent"}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      <Input
        label="Ulasan / Komentar"
        placeholder="Ceritakan pengalaman Anda bekerja sama dengan kami..."
        multiline
        value={comment}
        onChangeText={setComment}
      />

      <Button
        title="Kirim Rating"
        loading={submitMutation.isPending}
        disabled={!comment.trim()}
        onPress={() => submitMutation.mutate()}
        fullWidth
      />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 12, lineHeight: 18, marginBottom: 14 },
  list: { gap: 12, marginBottom: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { fontSize: 13, fontWeight: "600", flex: 1 },
  stars: { flexDirection: "row", gap: 6 },
});
