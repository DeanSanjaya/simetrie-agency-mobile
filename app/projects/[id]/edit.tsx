import React from "react";
import { useLocalSearchParams } from "expo-router";
import { isClientRole } from "@/utils/roles";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ProjectFormView } from "@/components/projects/ProjectFormView";

export default function EditProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RoleGuard allow={(r) => !isClientRole(r)}>
      <ProjectFormView projectId={id} />
    </RoleGuard>
  );
}
