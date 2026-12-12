import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  BarChart3,
  BriefcaseBusiness,
  CheckSquare,
  ChevronRight,
  CircleDollarSign,
  FolderKanban,
  LogOut,
  Settings,
  ShieldCheck,
  Star,
  Ticket,
  Trophy,
  Users,
} from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import {
  getDisplayRole,
  isAdminRole,
  isClientRole,
  isCreativeDirectorRole,
  isMarketingRole,
} from "@/utils/roles";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Badges";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface MenuItem {
  label: string;
  subtitle: string;
  route: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  visible: boolean;
}

export default function MoreScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const showToast = useToastStore((s) => s.showToast);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const role = user?.role;
  const isAdmin = isAdminRole(role);
  const isCD = isCreativeDirectorRole(role);
  const isMarketing = isMarketingRole(role);
  const isClient = isClientRole(role);

  const menuItems: MenuItem[] = [
    {
      label: "My Dashboard",
      subtitle: "Ringkasan tugas & proyek pribadi",
      route: "/(tabs)/my-dashboard",
      icon: CheckSquare,
      visible: isAdmin,
    },
    {
      label: "Proyek Internal",
      subtitle: "Daftar proyek internal agency",
      route: "/(tabs)/projects",
      icon: FolderKanban,
      visible: isMarketing,
    },
    {
      label: "Klien & Brand Identity",
      subtitle: "Kelola data klien dan identitas brand",
      route: "/(tabs)/clients",
      icon: Users,
      visible: !isClient && !isMarketing,
    },
    {
      label: "Invoices / Work Order",
      subtitle: "Tagihan, status pembayaran & PDF",
      route: "/(tabs)/invoices",
      icon: CircleDollarSign,
      visible: isAdmin,
    },
    {
      label: "Kupon & Promo",
      subtitle: "Template kupon dan reward klien",
      route: "/(tabs)/coupons",
      icon: Ticket,
      visible: isAdmin,
    },
    {
      label: "Analitik & Target",
      subtitle: "Tren pendapatan & target marketing",
      route: "/analytics",
      icon: BarChart3,
      visible: isAdmin || isCD,
    },
    {
      label: "Leaderboard",
      subtitle: "Peringkat performa & ketepatan waktu",
      route: "/leaderboard",
      icon: Trophy,
      visible: !isClient,
    },
    {
      label: "Rating Klien",
      subtitle: "Ulasan klien per Work Order",
      route: "/ratings",
      icon: Star,
      visible: !isClient,
    },
    {
      label: "Team",
      subtitle: "Daftar anggota & undang member baru",
      route: "/team",
      icon: Users,
      visible: isAdmin || isCD,
    },
    {
      label: "Roles",
      subtitle: "Kelola daftar role tim",
      route: "/roles",
      icon: ShieldCheck,
      visible: isAdmin || isCD,
    },
    {
      label: "Services",
      subtitle: "Daftar layanan & proyek aktif",
      route: "/services",
      icon: BriefcaseBusiness,
      visible: isAdmin || isCD,
    },
    {
      label: "Pengaturan Akun",
      subtitle: "Profil, avatar, rekening & ubah password",
      route: "/settings",
      icon: Settings,
      visible: true,
    },
  ].filter((m) => m.visible);

  const handleLogout = async () => {
    setConfirmLogout(false);
    await logout();
    showToast("Anda telah berhasil logout.", "success");
    router.replace("/(auth)/login");
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={isClient ? "Akun Saya" : "Menu Lainnya"}
        subtitle={getDisplayRole(role)}
      />
      <ScreenContainer scroll edges={[]}>
        <Pressable onPress={() => router.push("/settings")}>
          <Card style={styles.profileCard}>
            <View style={styles.profileRow}>
              <Avatar
                name={user?.name}
                imageUrl={user?.avatarUrl || user?.logoUrl}
                size={48}
              />
              <View style={styles.profileInfo}>
                <Text style={[styles.profileName, { color: colors.text }]}>
                  {user?.name || "Pengguna"}
                </Text>
                <Text
                  style={[styles.profileEmail, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {user?.email}
                </Text>
                <Text style={[styles.profileRole, { color: colors.brand }]}>
                  {getDisplayRole(role)}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Card>
        </Pressable>

        <Card padded={false} style={styles.menuCard}>
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.route}
                onPress={() => router.push(item.route as never)}
                style={[
                  styles.menuRow,
                  idx < menuItems.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[styles.iconBox, { backgroundColor: colors.brandSoft }]}
                >
                  <Icon size={18} color={colors.brand} />
                </View>
                <View style={styles.menuText}>
                  <Text style={[styles.menuTitle, { color: colors.text }]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[styles.menuSub, { color: colors.textMuted }]}
                    numberOfLines={1}
                  >
                    {item.subtitle}
                  </Text>
                </View>
                <ChevronRight size={17} color={colors.textMuted} />
              </Pressable>
            );
          })}
        </Card>

        <Pressable
          onPress={() => setConfirmLogout(true)}
          style={[
            styles.logoutBtn,
            { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
          ]}
        >
          <LogOut size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>
            Keluar (Logout)
          </Text>
        </Pressable>
      </ScreenContainer>

      <ConfirmDialog
        visible={confirmLogout}
        title="Konfirmasi Logout"
        message="Apakah Anda yakin ingin keluar dari akun ini?"
        confirmText="Keluar"
        destructive
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileCard: { marginBottom: 16 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: "700" },
  profileEmail: { fontSize: 12, marginTop: 2 },
  profileRole: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  menuCard: { overflow: "hidden", marginBottom: 16 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1 },
  menuTitle: { fontSize: 14, fontWeight: "600" },
  menuSub: { fontSize: 11, marginTop: 2 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  logoutText: { fontSize: 14, fontWeight: "700" },
});
