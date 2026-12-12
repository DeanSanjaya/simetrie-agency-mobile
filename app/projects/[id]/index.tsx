import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react-native";
import { projectsApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import {
  isAdminRole,
  isClientRole,
  isCreativeDirectorRole,
} from "@/utils/roles";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProjectOverviewTab } from "@/components/projects/ProjectOverviewTab";
import { ProjectTimelineTab } from "@/components/projects/ProjectTimelineTab";
import { ProjectContentPlanTab } from "@/components/projects/ProjectContentPlanTab";
import { ProjectReportsTab } from "@/components/projects/ProjectReportsTab";
import { ProjectKpiTab } from "@/components/projects/ProjectKpiTab";

type TabKey = "overview" | "timeline" | "content-plan" | "reports" | "kpi";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "timeline", label: "Timeline" },
  { key: "content-plan", label: "Content Plan" },
  { key: "reports", label: "Reports" },
  { key: "kpi", label: "KPI" },
];

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const isClient = isClientRole(user?.role);
  const isAdmin = isAdminRole(user?.role);
  const isCD = isCreativeDirectorRole(user?.role);

  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const projectQ = useQuery({
    queryKey: ["project", id],
    queryFn: () => projectsApi.getById(String(id)),
    enabled: Boolean(id),
  });

  if (projectQ.isLoading) {
    return (
      <ScreenContainer>
        <AppHeader title="Detail Proyek" showBack />
        <LoadingState />
      </ScreenContainer>
    );
  }

  const project = projectQ.data;
  if (!project) {
    return (
      <ScreenContainer>
        <AppHeader title="Detail Proyek" showBack />
        <EmptyState title="Proyek tidak ditemukan" />
      </ScreenContainer>
    );
  }

  const isProjectMember = Boolean(
    !isClient &&
      user?.id &&
      project.members?.some((m) => String(m.userId) === String(user.id)),
  );
  const isProjectManager = Boolean(
    !isClient &&
      user?.id &&
      project.members?.some(
        (m) => String(m.userId) === String(user.id) && m.isPic,
      ),
  );
  const canEditProject =
    (project.isInternal ? !isClient : isCD) &&
    (project.isInternal || !project.bonusDistributed);
  const canCompleteProject = project.isInternal ? !isClient : isCD;
  const canManagePmTools = !isClient && (isProjectManager || isAdmin || isCD);
  const canManageDeliverables =
    !isClient && (isProjectMember || isAdmin || isCD);
  const canComment = isClient || isProjectMember || isAdmin || isCD;

  return (
    <ScreenContainer>
      <AppHeader
        title={project.name}
        subtitle={`${project.client?.name || "Internal"} • ${project.service}`}
        showBack
        rightSlot={
          canEditProject ? (
            <Pressable
              onPress={() => router.push(`/projects/${project.id}/edit` as never)}
              hitSlop={8}
              style={[styles.editBtn, { backgroundColor: colors.elevated }]}
            >
              <Pencil size={16} color={colors.text} />
            </Pressable>
          ) : null
        }
      />

      <View
        style={[
          styles.tabBarWrap,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBar}
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[
                  styles.tabItem,
                  {
                    borderBottomColor: active ? colors.brand : "transparent",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    { color: active ? colors.brand : colors.textMuted },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScreenContainer
        scroll
        edges={[]}
        refreshing={projectQ.isRefetching}
        onRefresh={() => projectQ.refetch()}
      >
        {activeTab === "overview" ? (
          <ProjectOverviewTab
            project={project}
            userRole={user?.role}
            canCompleteProject={canCompleteProject}
            canManageDeliverables={canManageDeliverables}
            canComment={canComment}
          />
        ) : null}
        {activeTab === "timeline" ? (
          <ProjectTimelineTab
            projectId={project.id}
            canManage={canManagePmTools}
          />
        ) : null}
        {activeTab === "content-plan" ? (
          <ProjectContentPlanTab
            projectId={project.id}
            userRole={user?.role}
            canManage={canManagePmTools}
          />
        ) : null}
        {activeTab === "reports" ? (
          <ProjectReportsTab
            projectId={project.id}
            canManage={canManagePmTools}
          />
        ) : null}
        {activeTab === "kpi" ? (
          <ProjectKpiTab
            projectId={project.id}
            canManage={canManagePmTools}
          />
        ) : null}
      </ScreenContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBarWrap: { borderBottomWidth: 1 },
  tabBar: { paddingHorizontal: 12, gap: 6 },
  tabItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
  },
  tabLabel: { fontSize: 13, fontWeight: "700" },
});
