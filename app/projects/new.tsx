import React from "react";
import { useLocalSearchParams } from "expo-router";
import { isClientRole } from "@/utils/roles";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ProjectFormView } from "@/components/projects/ProjectFormView";

export default function NewProjectScreen() {
  const { invoiceId, internal } = useLocalSearchParams<{
    invoiceId?: string;
    internal?: string;
  }>();

  return (
    <RoleGuard allow={(r) => !isClientRole(r)}>
      <ProjectFormView
        initialInvoiceId={invoiceId}
        initialInternal={internal === "true"}
      />
    </RoleGuard>
  );
}
