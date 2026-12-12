import React from "react";
import { Tabs } from "expo-router";
import {
  CheckSquare,
  CircleDollarSign,
  FolderKanban,
  Home,
  Kanban,
  LayoutDashboard,
  Menu,
  Ticket,
  Users,
  Wallet,
} from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import {
  canAccessWallet,
  isAdminRole,
  isClientRole,
  isCreativeDirectorRole,
  isMarketingRole,
  isTalentRole,
} from "@/utils/roles";

export default function TabsLayout() {
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const isAdmin = isAdminRole(role);
  const isCD = isCreativeDirectorRole(role);
  const isMarketing = isMarketingRole(role);
  const isTalent = isTalentRole(role);
  const isClient = isClientRole(role);
  const hasWallet = canAccessWallet(role);

  const showOverview = isAdmin || isCD;
  const showBeranda = isClient;
  const showMyDashboard = isTalent;
  const showProjects = isAdmin || isCD || isTalent || isClient;
  const showKanban = isAdmin || isCD || isTalent;
  const showClients = isMarketing;
  const showInvoices = isCD || isMarketing || isClient;
  const showCoupons = isMarketing;
  const showWallet = hasWallet && (isAdmin || isMarketing || isTalent);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="overview"
        options={{
          title: "Overview",
          href: showOverview ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="beranda"
        options={{
          title: "Beranda",
          href: showBeranda ? undefined : null,
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="my-dashboard"
        options={{
          title: "Dashboard",
          href: showMyDashboard ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <CheckSquare size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: isClient ? "Projects" : "Proyek",
          href: showProjects ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <FolderKanban size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="kanban"
        options={{
          title: "Kanban",
          href: showKanban ? undefined : null,
          tabBarIcon: ({ color, size }) => <Kanban size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Klien",
          href: showClients ? undefined : null,
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="invoices"
        options={{
          title: isClient ? "Tagihan" : "Invoice",
          href: showInvoices ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <CircleDollarSign size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="coupons"
        options={{
          title: "Kupon",
          href: showCoupons ? undefined : null,
          tabBarIcon: ({ color, size }) => <Ticket size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: "Dompet",
          href: showWallet ? undefined : null,
          tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: isClient ? "Akun" : "Lainnya",
          tabBarIcon: ({ color, size }) => <Menu size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
