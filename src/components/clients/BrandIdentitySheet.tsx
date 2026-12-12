import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react-native";
import { clientsApi, getApiErrorMessage } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isSafeExternalUrl, openSafeUrl } from "@/utils/safeLinking";
import type { Client, ClientBrandIdentityItem } from "@/types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { LoadingState } from "../ui/LoadingState";
import { EmptyState } from "../ui/EmptyState";

interface BrandIdentitySheetProps {
  client: Client | null;
  onClose: () => void;
}

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function BrandIdentitySheet({
  client,
  onClose,
}: BrandIdentitySheetProps) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [newName, setNewName] = useState("");
  const [newVal, setNewVal] = useState("");
  const [editingItem, setEditingItem] =
    useState<ClientBrandIdentityItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editVal, setEditVal] = useState("");

  const queryKey = ["brand-identity", client?.id];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => clientsApi.getBrandIdentity(client!.id),
    enabled: Boolean(client?.id),
  });

  const items = Array.isArray(data) ? data : (data?.items ?? []);
  const canEdit = Array.isArray(data) ? true : Boolean(data?.canEdit);

  const addMutation = useMutation({
    mutationFn: () =>
      clientsApi.addBrandIdentityItem(client!.id, {
        parameterName: newName.trim(),
        parameterValue: newVal.trim(),
      }),
    onSuccess: () => {
      setNewName("");
      setNewVal("");
      qc.invalidateQueries({ queryKey });
      showToast("Parameter Brand Identity ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      clientsApi.updateBrandIdentityItem(client!.id, editingItem!.id, {
        parameterName: editName.trim(),
        parameterValue: editVal.trim(),
      }),
    onSuccess: () => {
      setEditingItem(null);
      qc.invalidateQueries({ queryKey });
      showToast("Parameter diperbarui.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId: number) =>
      clientsApi.deleteBrandIdentityItem(client!.id, itemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      showToast("Parameter dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <BottomSheetModal
      visible={Boolean(client)}
      onClose={onClose}
      title={`Brand Identity — ${client?.name || ""}`}
    >
      {isLoading ? (
        <LoadingState />
      ) : (
        <>
          {canEdit ? (
            <View
              style={[
                styles.addBox,
                { backgroundColor: colors.elevated, borderColor: colors.border },
              ]}
            >
              <Input
                label="Nama Parameter"
                placeholder="Contoh: Warna Primer / Font / Tone"
                value={newName}
                onChangeText={setNewName}
              />
              <Input
                label="Nilai"
                placeholder="Contoh: #20AACE atau https://..."
                value={newVal}
                onChangeText={setNewVal}
              />
              <Button
                title="Tambah Parameter"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                loading={addMutation.isPending}
                disabled={!newName.trim() || !newVal.trim()}
                onPress={() => addMutation.mutate()}
              />
            </View>
          ) : null}

          {items.length === 0 ? (
            <EmptyState
              title="Belum ada Brand Identity"
              description="Tambahkan panduan warna, font, atau tautan brand klien."
            />
          ) : (
            <View style={styles.list}>
              {items.map((item) => {
                const isEditing = editingItem?.id === item.id;
                const isHex = HEX_COLOR_REGEX.test(item.parameterValue.trim());
                const isUrl = isSafeExternalUrl(item.parameterValue.trim());

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    {isEditing ? (
                      <>
                        <Input
                          label="Parameter"
                          value={editName}
                          onChangeText={setEditName}
                        />
                        <Input
                          label="Nilai"
                          value={editVal}
                          onChangeText={setEditVal}
                        />
                        <View style={styles.editActions}>
                          <Button
                            title="Batal"
                            size="sm"
                            variant="outline"
                            onPress={() => setEditingItem(null)}
                          />
                          <Button
                            title="Simpan"
                            size="sm"
                            loading={updateMutation.isPending}
                            onPress={() => updateMutation.mutate()}
                          />
                        </View>
                      </>
                    ) : (
                      <View style={styles.itemRow}>
                        <View style={styles.itemMain}>
                          <Text
                            style={[styles.paramName, { color: colors.textMuted }]}
                          >
                            {item.parameterName}
                          </Text>
                          <View style={styles.valRow}>
                            {isHex ? (
                              <View
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor: item.parameterValue.trim(),
                                    borderColor: colors.border,
                                  },
                                ]}
                              />
                            ) : null}
                            {isUrl ? (
                              <Pressable
                                onPress={() => openSafeUrl(item.parameterValue)}
                                style={styles.linkRow}
                              >
                                <Text
                                  style={[styles.paramVal, { color: colors.brand }]}
                                  numberOfLines={2}
                                >
                                  {item.parameterValue}
                                </Text>
                                <ExternalLink size={13} color={colors.brand} />
                              </Pressable>
                            ) : (
                              <Text
                                style={[styles.paramVal, { color: colors.text }]}
                              >
                                {item.parameterValue}
                              </Text>
                            )}
                          </View>
                        </View>
                        {canEdit ? (
                          <View style={styles.iconActions}>
                            <Pressable
                              onPress={() => {
                                setEditingItem(item);
                                setEditName(item.parameterName);
                                setEditVal(item.parameterValue);
                              }}
                              hitSlop={8}
                            >
                              <Pencil size={16} color={colors.textSecondary} />
                            </Pressable>
                            <Pressable
                              onPress={() => deleteMutation.mutate(item.id)}
                              hitSlop={8}
                            >
                              <Trash2 size={16} color={colors.danger} />
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  addBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  list: { gap: 10 },
  itemCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
  itemRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  itemMain: { flex: 1 },
  paramName: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  valRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  swatch: { width: 18, height: 18, borderRadius: 4, borderWidth: 1 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1 },
  paramVal: { fontSize: 14, fontWeight: "600", flex: 1 },
  iconActions: { flexDirection: "row", gap: 12, paddingTop: 2 },
  editActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end" },
});
