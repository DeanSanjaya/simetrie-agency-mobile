import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, KeyRound, LogOut, Moon } from "lucide-react-native";
import { authApi, getApiErrorMessage } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme, useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { getDisplayRole, isClientRole } from "@/utils/roles";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Badges";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  mandiriAccountNumber: z.string().trim().optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: z.string().min(6, "Password baru minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi password wajib diisi"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Konfirmasi password baru tidak cocok",
    path: ["confirmPassword"],
  });

export default function SettingsScreen() {
  const router = useRouter();
  const colors = useTheme();
  const darkMode = useThemeStore((s) => s.darkMode);
  const toggleDarkMode = useThemeStore((s) => s.toggleDarkMode);
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const logout = useAuthStore((s) => s.logout);
  const showToast = useToastStore((s) => s.showToast);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      mandiriAccountNumber: user?.mandiriAccountNumber || "",
    },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast("Izin galeri diperlukan untuk mengganti avatar.", "error");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]?.base64) return;
    const asset = result.assets[0];
    const mime = asset.mimeType || "image/jpeg";
    const dataUri = `data:${mime};base64,${asset.base64}`;

    setUploadingAvatar(true);
    try {
      const updated = await authApi.updateProfile({
        avatarBase64: dataUri,
        avatarName: asset.fileName || "avatar.jpg",
      });
      updateUser(updated);
      showToast("Foto profil berhasil diperbarui.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const onSaveProfile = async (values: z.infer<typeof profileSchema>) => {
    try {
      const updated = await authApi.updateProfile({
        name: values.name,
        mandiriAccountNumber: values.mandiriAccountNumber || undefined,
      });
      updateUser(updated);
      showToast("Profil berhasil disimpan.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const onChangePassword = async (values: z.infer<typeof passwordSchema>) => {
    try {
      await authApi.changePassword(values.currentPassword, values.newPassword);
      passwordForm.reset();
      showToast("Password berhasil diubah.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleLogout = async () => {
    setConfirmLogout(false);
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <ScreenContainer>
      <AppHeader title="Pengaturan" subtitle={getDisplayRole(user?.role)} showBack />
      <ScreenContainer scroll keyboardAware edges={[]}>
        <Card style={styles.section}>
          <View style={styles.avatarRow}>
            <Avatar
              name={user?.name}
              imageUrl={user?.avatarUrl || user?.logoUrl}
              size={64}
            />
            <View style={styles.avatarMeta}>
              <Text style={[styles.name, { color: colors.text }]}>
                {user?.name}
              </Text>
              <Text style={[styles.email, { color: colors.textMuted }]}>
                {user?.email}
              </Text>
              {!isClientRole(user?.role) ? (
                <Pressable
                  onPress={handlePickAvatar}
                  disabled={uploadingAvatar}
                  style={[
                    styles.uploadBtn,
                    { backgroundColor: colors.brandSoft },
                  ]}
                >
                  <Camera size={14} color={colors.brand} />
                  <Text style={[styles.uploadText, { color: colors.brand }]}>
                    {uploadingAvatar ? "Mengunggah..." : "Ubah Foto Profil"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Card>

        {!isClientRole(user?.role) ? (
          <Card style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Informasi Profil & Rekening
            </Text>
            <Controller
              control={profileForm.control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Nama Lengkap"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={profileForm.formState.errors.name?.message}
                />
              )}
            />
            <Controller
              control={profileForm.control}
              name="mandiriAccountNumber"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="No. Rekening Mandiri"
                  placeholder="Contoh: 1230004567890"
                  keyboardType="numeric"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />
            <Button
              title="Simpan Profil"
              onPress={profileForm.handleSubmit(onSaveProfile)}
              loading={profileForm.formState.isSubmitting}
              fullWidth
            />
          </Card>
        ) : null}

        <Card style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Moon size={18} color={colors.brand} />
              <View>
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  Mode Gelap (Dark Mode)
                </Text>
                <Text style={[styles.switchSub, { color: colors.textMuted }]}>
                  Sesuaikan tampilan aplikasi
                </Text>
              </View>
            </View>
            <Switch
              value={darkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: colors.border, true: colors.brand }}
              thumbColor="#ffffff"
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.cardHead}>
            <KeyRound size={17} color={colors.brand} />
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
              Ubah Password
            </Text>
          </View>
          <Controller
            control={passwordForm.control}
            name="currentPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password Saat Ini"
                isPassword
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={passwordForm.formState.errors.currentPassword?.message}
              />
            )}
          />
          <Controller
            control={passwordForm.control}
            name="newPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password Baru"
                isPassword
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={passwordForm.formState.errors.newPassword?.message}
              />
            )}
          />
          <Controller
            control={passwordForm.control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Konfirmasi Password Baru"
                isPassword
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={passwordForm.formState.errors.confirmPassword?.message}
              />
            )}
          />
          <Button
            title="Perbarui Password"
            variant="secondary"
            onPress={passwordForm.handleSubmit(onChangePassword)}
            loading={passwordForm.formState.isSubmitting}
            fullWidth
          />
        </Card>

        <Button
          title="Keluar (Logout)"
          variant="danger"
          icon={<LogOut size={16} color="#ffffff" />}
          onPress={() => setConfirmLogout(true)}
          fullWidth
        />
      </ScreenContainer>

      <ConfirmDialog
        visible={confirmLogout}
        title="Konfirmasi Logout"
        message="Anda yakin ingin keluar dari aplikasi?"
        confirmText="Keluar"
        destructive
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatarMeta: { flex: 1 },
  name: { fontSize: 17, fontWeight: "700" },
  email: { fontSize: 12, marginTop: 2 },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  uploadText: { fontSize: 12, fontWeight: "600" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  switchLabel: { fontSize: 14, fontWeight: "600" },
  switchSub: { fontSize: 11, marginTop: 1 },
});
