import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "expo-router";
import { FolderKanban, Palette, Pencil, Plus, Search, Trash2, Users } from "lucide-react-native";
import { clientsApi, getApiErrorMessage } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { useDebounce } from "@/hooks/useDebounce";
import { CLIENT_STATUSES } from "@/utils/constants";
import { formatRupiah } from "@/utils/formatters";
import { isAdminRole, isClientRole, isMarketingRole } from "@/utils/roles";
import type { Client } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar, StatusBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectModal } from "@/components/ui/SelectModal";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { BrandIdentitySheet } from "@/components/clients/BrandIdentitySheet";

const clientSchema = z.object({
  name: z.string().trim().min(2, "Nama perusahaan/klien wajib diisi"),
  contactName: z.string().trim().min(2, "Nama kontak wajib diisi"),
  email: z.string().trim().email("Format email tidak valid"),
  phone: z.string().trim().optional(),
  status: z.string().optional(),
  source: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type ClientForm = z.infer<typeof clientSchema>;

export default function ClientsScreen() {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);

  const canManage = isAdminRole(user?.role) || isMarketingRole(user?.role);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);
  const [brandClient, setBrandClient] = useState<Client | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: "",
      contactName: "",
      email: "",
      phone: "",
      status: "contacted",
      source: "",
      notes: "",
    },
  });

  const clientsQ = useQuery({
    queryKey: ["clients", debouncedSearch, statusFilter],
    queryFn: () =>
      clientsApi.getPaginated({
        page: 1,
        limit: 50,
        q: debouncedSearch.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (values: ClientForm) =>
      editing
        ? clientsApi.update(editing.id, values)
        : clientsApi.create(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      setFormOpen(false);
      showToast(
        editing ? "Data klien diperbarui." : "Klien baru ditambahkan.",
        "success",
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => clientsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      setDeleting(null);
      showToast("Klien dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      name: "",
      contactName: "",
      email: "",
      phone: "",
      status: "contacted",
      source: "",
      notes: "",
    });
    setFormOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    reset({
      name: c.name,
      contactName: c.contactName,
      email: c.email,
      phone: c.phone || "",
      status: c.status || "contacted",
      source: c.source || "",
      notes: c.notes || "",
    });
    setFormOpen(true);
  };

  const clients = clientsQ.data?.data ?? [];

  return (
    <RoleGuard allow={(r) => !isClientRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Clients"
          subtitle={`${clientsQ.data?.meta?.total ?? clients.length} klien`}
          rightSlot={
            canManage ? (
              <Button
                title="Klien"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={openCreate}
              />
            ) : null
          }
        />

        <View style={styles.toolbar}>
          <Input
            placeholder="Cari nama klien, kontak, email..."
            value={search}
            onChangeText={setSearch}
            containerStyle={styles.searchBox}
            rightElement={<Search size={16} color={colors.textMuted} />}
          />
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={["all", ...CLIENT_STATUSES]}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.filterChips}
            renderItem={({ item }) => {
              const active = statusFilter === item;
              return (
                <Pressable
                  onPress={() => setStatusFilter(item)}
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
                    {item === "all" ? "Semua" : item}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>

        {clientsQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={clients}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={clientsQ.isRefetching}
                onRefresh={() => {
                  clientsQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            renderItem={({ item }) => (
              <Card style={styles.clientCard}>
                <View style={styles.cardTop}>
                  <Avatar
                    name={item.name}
                    imageUrl={item.logoUrl}
                    size={42}
                  />
                  <View style={styles.cardInfo}>
                    <Text style={[styles.clientName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text
                      style={[styles.clientSub, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {item.contactName} • {item.email}
                    </Text>
                  </View>
                  <StatusBadge status={item.status || "contacted"} />
                </View>

                <View
                  style={[
                    styles.metaRow,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <Text style={[styles.valueText, { color: colors.text }]}>
                    Total Nilai: {formatRupiah(item.totalValue)}
                  </Text>
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() =>
                        router.push(`/(tabs)/projects?clientId=${item.id}` as never)
                      }
                      style={[
                        styles.actionChip,
                        { backgroundColor: colors.elevated },
                      ]}
                    >
                      <FolderKanban size={13} color={colors.text} />
                      <Text style={[styles.actionText, { color: colors.text }]}>
                        Proyek
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setBrandClient(item)}
                      style={[
                        styles.actionChip,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <Palette size={13} color={colors.brand} />
                      <Text style={[styles.actionText, { color: colors.brand }]}>
                        Brand
                      </Text>
                    </Pressable>
                    {canManage ? (
                      <>
                        <Pressable
                          onPress={() => openEdit(item)}
                          hitSlop={8}
                          style={styles.iconAction}
                        >
                          <Pencil size={16} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => setDeleting(item)}
                          hitSlop={8}
                          style={styles.iconAction}
                        >
                          <Trash2 size={16} color={colors.danger} />
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                </View>
              </Card>
            )}
            ListEmptyComponent={
              <EmptyState
                title="Tidak ada klien"
                description="Tambahkan klien baru atau ubah filter pencarian."
                icon={<Users size={24} color={colors.textMuted} />}
              />
            }
          />
        )}

        <BottomSheetModal
          visible={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? "Edit Klien" : "Tambah Klien Baru"}
        >
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Nama Perusahaan / Klien"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="contactName"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Nama Kontak (PIC)"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.contactName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="No. Telepon / WhatsApp"
                keyboardType="phone-pad"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="status"
            render={({ field: { onChange, value } }) => (
              <SelectModal
                label="Status Pipeline"
                value={value}
                options={CLIENT_STATUSES.map((s) => ({ label: s, value: s }))}
                onSelect={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Catatan"
                multiline
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
              />
            )}
          />
          <Button
            title={editing ? "Simpan Perubahan" : "Tambah Klien"}
            loading={saveMutation.isPending}
            onPress={handleSubmit((v) => saveMutation.mutate(v))}
            fullWidth
          />
        </BottomSheetModal>

        <BrandIdentitySheet
          client={brandClient}
          onClose={() => setBrandClient(null)}
        />

        <ConfirmDialog
          visible={Boolean(deleting)}
          title="Hapus Klien"
          message={`Yakin ingin menghapus klien "${deleting?.name}"?`}
          confirmText="Hapus"
          destructive
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onCancel={() => setDeleting(null)}
        />
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: 16, paddingTop: 12 },
  searchBox: { marginBottom: 10 },
  filterChips: { gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: "600" },
  listContent: { padding: 16, paddingTop: 4, gap: 12 },
  clientCard: { padding: 14 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardInfo: { flex: 1 },
  clientName: { fontSize: 15, fontWeight: "700" },
  clientSub: { fontSize: 12, marginTop: 2 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  valueText: { fontSize: 12, fontWeight: "700" },
  actions: { flexDirection: "row", alignItems: "center", gap: 10 },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  actionText: { fontSize: 12, fontWeight: "600" },
  iconAction: { padding: 4 },
});
