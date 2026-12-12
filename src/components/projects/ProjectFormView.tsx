import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react-native";
import {
  authApi,
  clientsApi,
  getApiErrorMessage,
  invoicesApi,
  projectsApi,
  servicesApi,
} from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatRupiah } from "@/utils/formatters";
import { isCreativeDirectorRole } from "@/utils/roles";
import type { ProjectDeduction, ProjectStatus } from "@/types";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SelectModal } from "@/components/ui/SelectModal";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";

interface MemberDraft {
  userId: string;
  userName: string;
  isPic: boolean;
  bonusPercentage: string;
  taskRole: string;
}

interface ProjectFormViewProps {
  projectId?: string;
  initialInvoiceId?: string;
  initialInternal?: boolean;
}

const PROJECT_STATUSES: ProjectStatus[] = [
  "On track",
  "At risk",
  "Review",
  "Completed",
  "On hold",
];

export function ProjectFormView({
  projectId,
  initialInvoiceId,
  initialInternal = false,
}: ProjectFormViewProps) {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);
  const isEdit = Boolean(projectId);
  const isCD = isCreativeDirectorRole(user?.role);

  const [name, setName] = useState("");
  const [isInternal, setIsInternal] = useState(!isCD || initialInternal);
  const [clientId, setClientId] = useState("");
  const [invoiceId, setInvoiceId] = useState(initialInvoiceId || "");
  const [service, setService] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("On track");
  const [dueDate, setDueDate] = useState("");
  const [grossBudget, setGrossBudget] = useState(0);
  const [description, setDescription] = useState("");
  const [deductions, setDeductions] = useState<ProjectDeduction[]>([]);
  const [members, setMembers] = useState<MemberDraft[]>([]);
  const [candidateUserId, setCandidateUserId] = useState("");
  const [initialized, setInitialized] = useState(!isEdit);

  const clientsQ = useQuery({
    queryKey: ["clients-all"],
    queryFn: () => clientsApi.getAll(),
  });
  const invoicesQ = useQuery({
    queryKey: ["invoices-all"],
    queryFn: invoicesApi.getAll,
  });
  const servicesQ = useQuery({
    queryKey: ["services-all"],
    queryFn: servicesApi.getAll,
  });
  const teamQ = useQuery({
    queryKey: ["team-all"],
    queryFn: authApi.getTeam,
  });
  const projectQ = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.getById(projectId!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (isEdit && projectQ.data && !initialized) {
      const p = projectQ.data;
      if (!p.isInternal && !isCD) {
        showToast("Hanya Creative Director yang dapat mengubah proyek klien.", "error");
        router.back();
        return;
      }
      setName(p.name);
      setIsInternal(Boolean(p.isInternal));
      setClientId(p.clientId || "");
      setInvoiceId(p.invoiceId || "");
      setService(p.service || "");
      setStatus(p.status);
      setDueDate(p.dueDate ? p.dueDate.slice(0, 10) : "");
      setGrossBudget(Number(p.grossBudget ?? p.budget ?? 0));
      setDescription(p.description || "");
      setDeductions(p.deductions ?? []);
      setMembers(
        (p.members ?? []).map((m) => ({
          userId: m.userId,
          userName: m.user?.name || m.userId,
          isPic: Boolean(m.isPic),
          bonusPercentage: String(m.bonusPercentage ?? 0),
          taskRole: m.taskRole || "",
        })),
      );
      setInitialized(true);
    }
  }, [isEdit, projectQ.data, initialized]);

  useEffect(() => {
    if (!isEdit && initialInvoiceId && invoicesQ.data) {
      const inv = invoicesQ.data.find((i) => i.id === initialInvoiceId);
      if (inv) {
        setClientId(inv.clientId);
        if (inv.service) setService(inv.service);
        setGrossBudget(Number(inv.remainingBudget ?? inv.amount ?? 0));
      }
    }
  }, [isEdit, initialInvoiceId, invoicesQ.data]);

  const totalDeductions = deductions.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const netBudget = Math.max(0, grossBudget - totalDeductions);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Nama proyek wajib diisi.");
      if (!service.trim()) throw new Error("Layanan wajib dipilih.");
      if (!isInternal && !clientId) throw new Error("Klien wajib dipilih.");

      const payload = {
        name: name.trim(),
        isInternal,
        clientId: isInternal ? null : clientId,
        invoiceId: isInternal || !invoiceId ? null : invoiceId,
        service: service.trim(),
        status,
        dueDate: dueDate.trim() || null,
        grossBudget: isInternal ? 0 : grossBudget,
        budget: isInternal ? 0 : netBudget,
        description: description.trim() || undefined,
        deductions: deductions.map((d) => ({
          name: d.name.trim() || "Potongan",
          amount: Number(d.amount) || 0,
        })),
        members: members.map((m) => ({
          userId: m.userId,
          isPic: m.isPic,
          bonusPercentage: Number(m.bonusPercentage) || 0,
          taskRole: m.taskRole.trim() || null,
        })),
      };

      return isEdit
        ? projectsApi.update(projectId!, payload)
        : projectsApi.create(payload);
    },
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["overview-projects"] });
      if (projectId) qc.invalidateQueries({ queryKey: ["project", projectId] });
      showToast(
        isEdit ? "Proyek berhasil diperbarui." : "Proyek baru berhasil dibuat.",
        "success",
      );
      router.replace(`/projects/${saved.id}` as never);
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  if (isEdit && projectQ.isLoading) {
    return (
      <ScreenContainer>
        <AppHeader title="Edit Proyek" showBack />
        <LoadingState />
      </ScreenContainer>
    );
  }

  const teamOptions = (teamQ.data ?? [])
    .filter((u) => !members.some((m) => m.userId === u.id))
    .map((u) => ({ label: u.name, value: u.id, subtitle: u.role }));

  return (
    <ScreenContainer>
      <AppHeader
        title={isEdit ? "Edit Proyek" : "Buat Proyek Baru"}
        showBack
      />
      <ScreenContainer scroll keyboardAware edges={[]}>
        <Card style={styles.card}>
          {!isEdit && isCD ? (
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.text }]}>
                Proyek Internal Agency
              </Text>
              <Switch
                value={isInternal}
                onValueChange={setIsInternal}
                trackColor={{ false: colors.border, true: colors.brand }}
                thumbColor="#ffffff"
              />
            </View>
          ) : null}

          <Input
            label="Nama Proyek"
            placeholder="Contoh: Campaign Ramadhan 2026"
            value={name}
            onChangeText={setName}
          />

          {!isInternal ? (
            <>
              <SelectModal
                label="Klien"
                placeholder="Pilih klien..."
                value={clientId}
                options={(clientsQ.data ?? []).map((c) => ({
                  label: c.name,
                  value: c.id,
                  subtitle: c.contactName,
                }))}
                onSelect={setClientId}
              />

              <SelectModal
                label="Invoice / Work Order (Opsional)"
                placeholder="Pilih invoice terkait..."
                value={invoiceId}
                options={[
                  { label: "Tanpa Invoice", value: "" },
                  ...(invoicesQ.data ?? [])
                    .filter((i) => !clientId || i.clientId === clientId)
                    .map((i) => ({
                      label: i.invoiceNumber,
                      value: i.id,
                      subtitle: formatRupiah(i.amount),
                    })),
                ]}
                onSelect={setInvoiceId}
              />
            </>
          ) : null}

          <SelectModal
            label="Layanan"
            placeholder="Pilih layanan..."
            value={service}
            options={(servicesQ.data ?? []).map((s) => ({
              label: s.name,
              value: s.name,
            }))}
            onSelect={setService}
          />

          <SelectModal
            label="Status Proyek"
            value={status}
            searchable={false}
            options={PROJECT_STATUSES.map((s) => ({ label: s, value: s }))}
            onSelect={(v) => setStatus(v as ProjectStatus)}
          />

          <Input
            label="Deadline (YYYY-MM-DD)"
            placeholder="2026-12-31"
            value={dueDate}
            onChangeText={setDueDate}
          />

          {!isInternal ? (
            <>
              <CurrencyInput
                label="Gross Budget (Rp)"
                value={grossBudget}
                onChangeValue={setGrossBudget}
              />

              <View style={styles.subHeader}>
                <Text style={[styles.subTitle, { color: colors.text }]}>
                  Potongan / Deductions
                </Text>
                <Pressable
                  onPress={() =>
                    setDeductions((prev) => [...prev, { name: "", amount: 0 }])
                  }
                  style={[styles.miniAdd, { backgroundColor: colors.brandSoft }]}
                >
                  <Plus size={14} color={colors.brand} />
                  <Text style={[styles.miniAddText, { color: colors.brand }]}>
                    Tambah
                  </Text>
                </Pressable>
              </View>

              {deductions.map((d, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.nestedBox,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.nestedHead}>
                    <Text style={[styles.nestedLabel, { color: colors.textMuted }]}>
                      Potongan #{idx + 1}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setDeductions((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                  <Input
                    label="Nama Potongan"
                    value={d.name}
                    onChangeText={(txt) =>
                      setDeductions((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, name: txt } : row,
                        ),
                      )
                    }
                  />
                  <CurrencyInput
                    label="Nominal (Rp)"
                    value={d.amount}
                    onChangeValue={(val) =>
                      setDeductions((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, amount: val } : row,
                        ),
                      )
                    }
                  />
                </View>
              ))}

              <View
                style={[
                  styles.netBox,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                ]}
              >
                <Text style={[styles.netLabel, { color: colors.brandDark }]}>
                  Net Budget Proyek:
                </Text>
                <Text style={[styles.netVal, { color: colors.brand }]}>
                  {formatRupiah(netBudget)}
                </Text>
              </View>
            </>
          ) : null}

          <Input
            label="Deskripsi"
            multiline
            value={description}
            onChangeText={setDescription}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.subTitle, { color: colors.text, marginBottom: 10 }]}>
            Alokasi Tim & Bonus
          </Text>
          <SelectModal
            label="Tambah Anggota Tim"
            placeholder="Pilih anggota..."
            value={candidateUserId}
            options={teamOptions}
            onSelect={(uid) => {
              const found = (teamQ.data ?? []).find((u) => u.id === uid);
              if (!found) return;
              setMembers((prev) => [
                ...prev,
                {
                  userId: found.id,
                  userName: found.name,
                  isPic: prev.length === 0,
                  bonusPercentage: "0",
                  taskRole: found.role,
                },
              ]);
              setCandidateUserId("");
            }}
          />

          {members.map((m, idx) => (
            <View
              key={m.userId}
              style={[
                styles.nestedBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.nestedHead}>
                <Text style={[styles.memberName, { color: colors.text }]}>
                  {m.userName}
                </Text>
                <Pressable
                  onPress={() =>
                    setMembers((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
              <View style={styles.memberRow}>
                <Input
                  label="Bonus (%)"
                  keyboardType="numeric"
                  value={m.bonusPercentage}
                  onChangeText={(txt) =>
                    setMembers((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, bonusPercentage: txt } : row,
                      ),
                    )
                  }
                  containerStyle={{ flex: 1, marginBottom: 0 }}
                />
                <View style={styles.picBox}>
                  <Text style={[styles.picLabel, { color: colors.textMuted }]}>
                    PIC
                  </Text>
                  <Switch
                    value={m.isPic}
                    onValueChange={(val) =>
                      setMembers((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, isPic: val } : row,
                        ),
                      )
                    }
                    trackColor={{ false: colors.border, true: colors.brand }}
                    thumbColor="#ffffff"
                  />
                </View>
              </View>
            </View>
          ))}
        </Card>

        <Button
          title={isEdit ? "Simpan Perubahan" : "Simpan Proyek"}
          loading={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
          fullWidth
          size="lg"
        />
      </ScreenContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  switchLabel: { fontSize: 14, fontWeight: "600" },
  subHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  subTitle: { fontSize: 14, fontWeight: "700" },
  miniAdd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  miniAddText: { fontSize: 12, fontWeight: "600" },
  nestedBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  nestedHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  nestedLabel: { fontSize: 12, fontWeight: "700" },
  memberName: { fontSize: 14, fontWeight: "700" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  picBox: { alignItems: "center", gap: 4 },
  picLabel: { fontSize: 11, fontWeight: "600" },
  netBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  netLabel: { fontSize: 13, fontWeight: "600" },
  netVal: { fontSize: 15, fontWeight: "800" },
});
