import React, { useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react-native";
import { authApi, getApiErrorMessage, rolesApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isAdminRole, isCreativeDirectorRole } from "@/utils/roles";
import type { User } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar, Badge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectModal } from "@/components/ui/SelectModal";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function TeamScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = isAdminRole(user?.role);
  const showToast = useToastStore((s) => s.showToast);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [mandiriAcc, setMandiriAcc] = useState("");

  const teamQ = useQuery({
    queryKey: ["team-all"],
    queryFn: authApi.getTeam,
  });

  const rolesQ = useQuery({
    queryKey: ["roles-all"],
    queryFn: rolesApi.getAll,
  });

  const inviteMutation = useMutation({
    mutationFn: () => {
      const selectedRole = (rolesQ.data ?? []).find(
        (r) => String(r.id) === roleId,
      );
      return authApi.inviteMember({
        name: name.trim(),
        email: email.trim(),
        password: password || undefined,
        roleId: selectedRole?.id,
        role: selectedRole?.name,
        mandiriAccountNumber: mandiriAcc.trim(),
      });
    },
    onSuccess: () => {
      setInviteOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setMandiriAcc("");
      qc.invalidateQueries({ queryKey: ["team-all"] });
      showToast("Anggota tim berhasil ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      authApi.updateTeamStatus(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team-all"] });
      showToast("Status anggota diperbarui.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isCreativeDirectorRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Team"
          subtitle={`${teamQ.data?.length ?? 0} anggota`}
          showBack
          rightSlot={
            isAdmin ? (
              <Button
                title="Undang"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={() => setInviteOpen(true)}
              />
            ) : null
          }
        />

        {teamQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={teamQ.data ?? []}
            keyExtractor={(item: User) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={teamQ.isRefetching}
                onRefresh={() => {
                  teamQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            renderItem={({ item }) => (
              <Card style={styles.card}>
                <View style={styles.row}>
                  <Avatar
                    name={item.name}
                    imageUrl={item.avatarUrl}
                    size={40}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.email, { color: colors.textMuted }]}>
                      {item.email}
                    </Text>
                    <Badge
                      label={item.roleInfo?.name || item.role}
                      tone="brand"
                      style={{ marginTop: 4 }}
                    />
                  </View>
                  <Switch
                    value={item.isActive !== false}
                    disabled={!isAdmin}
                    onValueChange={(val) =>
                      toggleStatusMutation.mutate({
                        id: item.id,
                        isActive: val,
                      })
                    }
                    trackColor={{ false: colors.border, true: colors.brand }}
                    thumbColor="#ffffff"
                  />
                </View>
              </Card>
            )}
            ListEmptyComponent={
              <EmptyState
                title="Belum ada anggota tim"
                icon={<Users size={24} color={colors.textMuted} />}
              />
            }
          />
        )}

        <BottomSheetModal
          visible={inviteOpen}
          onClose={() => setInviteOpen(false)}
          title="Tambah Anggota Tim"
        >
          <Input label="Nama Lengkap" value={name} onChangeText={setName} />
          <Input
            label="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <SelectModal
            label="Role"
            placeholder="Pilih role..."
            value={roleId}
            options={(rolesQ.data ?? []).map((r) => ({
              label: r.name,
              value: String(r.id),
              subtitle: r.description,
            }))}
            onSelect={setRoleId}
          />
          <Input
            label="No. Rekening Mandiri"
            keyboardType="numeric"
            value={mandiriAcc}
            onChangeText={setMandiriAcc}
          />
          <Input
            label="Password Awal (Opsional)"
            isPassword
            value={password}
            onChangeText={setPassword}
          />
          <Button
            title="Tambahkan Anggota"
            loading={inviteMutation.isPending}
            disabled={!name.trim() || !email.trim() || !mandiriAcc.trim()}
            onPress={() => inviteMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  card: { padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 15, fontWeight: "700" },
  email: { fontSize: 12, marginTop: 1 },
});
