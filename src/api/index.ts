import { api } from "./client";
import type {
  AdminWalletSummary,
  AnalyticsSummary,
  AppNotification,
  Client,
  ClientBrandIdentityItem,
  ClientCoupon,
  CouponTemplate,
  DashboardSummary,
  DeadlineSummaryResponse,
  Invoice,
  KanbanData,
  LeaderboardResponse,
  PaginatedResponse,
  PortalSummary,
  Project,
  ProjectComment,
  ProjectContentPlan,
  ProjectDeliverable,
  ProjectKpiItem,
  ProjectMonthlyReport,
  ProjectTimeline,
  RatingsResponse,
  Role,
  Service,
  Task,
  TaskChecklistItem,
  User,
  UserProfile,
  WalletResponse,
  WalletWithdrawal,
} from "../types";

export { api, getApiErrorMessage } from "./client";

// ─── Auth ─────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api
      .post<{ data: { user: UserProfile; token: string } }>("/auth/login", {
        email,
        password,
      })
      .then((r) => r.data.data),
  register: (name: string, email: string, password: string, role?: string) =>
    api
      .post("/auth/register", { name, email, password, role })
      .then((r) => r.data.data),
  getMe: () =>
    api.get<{ data: UserProfile }>("/auth/me").then((r) => r.data.data),
  updateProfile: (data: {
    name?: string;
    mandiriAccountNumber?: string;
    avatarBase64?: string;
    avatarName?: string;
  }) =>
    api
      .put<{ data: UserProfile }>("/auth/profile", data)
      .then((r) => r.data.data),
  getTeam: () => api.get<{ data: User[] }>("/auth/team").then((r) => r.data.data),
  inviteMember: (data: {
    name: string;
    email: string;
    role?: string;
    roleId?: number;
    password?: string;
    joinedAt?: string | null;
    mandiriAccountNumber: string;
  }) => api.post("/auth/invite", data).then((r) => r.data.data),
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }).then((r) => r.data.data),
  checkResetToken: (token: string) =>
    api
      .get(`/auth/check-reset-token/${encodeURIComponent(token)}`)
      .then((r) => r.data.data),
  resetPassword: (token: string, password: string) =>
    api.post("/auth/reset-password", { token, password }).then((r) => r.data.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api
      .post("/auth/change-password", { currentPassword, newPassword })
      .then((r) => r.data.data),
  updateTeamStatus: (id: string, isActive: boolean) =>
    api.patch(`/auth/team/${id}/status`, { isActive }).then((r) => r.data.data),
};

// ─── Dashboard ────────────────────────────────────────────────────
export const dashboardApi = {
  getSummary: () =>
    api.get<{ data: DashboardSummary }>("/dashboard/summary").then((r) => r.data.data),
};

// ─── Projects ─────────────────────────────────────────────────────
export const projectsApi = {
  getAll: (
    params?:
      | string
      | {
          q?: string;
          clientId?: string;
          excludeCompleted?: boolean;
          isInternal?: boolean;
        },
  ) => {
    const query = typeof params === "string" ? { q: params } : params;
    return api
      .get<{ data: Project[] }>("/projects", { params: query })
      .then((r) => r.data.data);
  },
  getPaginated: (
    params: {
      page?: number;
      limit?: number;
      q?: string;
      service?: string;
      clientId?: string;
      excludeCompleted?: boolean;
      isInternal?: boolean;
    },
    signal?: AbortSignal,
  ) =>
    api
      .get<PaginatedResponse<Project>>("/projects", { params, signal })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),
  getById: (id: string) =>
    api.get<{ data: Project }>(`/projects/${id}`).then((r) => r.data.data),
  create: (data: object) =>
    api.post<{ data: Project }>("/projects", data).then((r) => r.data.data),
  update: (id: string, data: object) =>
    api.put<{ data: Project }>(`/projects/${id}`, data).then((r) => r.data.data),
  complete: (id: string) =>
    api.post(`/projects/${id}/complete`).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/projects/${id}`).then((r) => r.data),
  getDeliverables: (projectId: string) =>
    api
      .get<{ data: ProjectDeliverable[] }>(`/projects/${projectId}/deliverables`)
      .then((r) => r.data.data),
  addDeliverable: (projectId: string, data: object) =>
    api
      .post<{ data: ProjectDeliverable }>(`/projects/${projectId}/deliverables`, data)
      .then((r) => r.data.data),
  deleteDeliverable: (projectId: string, deliverableId: number) =>
    api
      .delete(`/projects/${projectId}/deliverables/${deliverableId}`)
      .then((r) => r.data),
  getComments: (projectId: string) =>
    api
      .get<{ data: ProjectComment[] }>(`/projects/${projectId}/comments`)
      .then((r) => r.data.data),
  addComment: (projectId: string, data: object) =>
    api
      .post<{ data: ProjectComment }>(`/projects/${projectId}/comments`, data)
      .then((r) => r.data.data),
  getTimelines: (projectId: string) =>
    api
      .get<{ data: ProjectTimeline[] }>(`/projects/${projectId}/timelines`)
      .then((r) => r.data.data),
  createTimeline: (projectId: string, data: object) =>
    api
      .post<{ data: ProjectTimeline }>(`/projects/${projectId}/timelines`, data)
      .then((r) => r.data.data),
  updateTimeline: (projectId: string, timelineId: number, data: object) =>
    api
      .put<{ data: ProjectTimeline }>(
        `/projects/${projectId}/timelines/${timelineId}`,
        data,
      )
      .then((r) => r.data.data),
  deleteTimeline: (projectId: string, timelineId: number) =>
    api
      .delete(`/projects/${projectId}/timelines/${timelineId}`)
      .then((r) => r.data),
  getKpis: (projectId: string) =>
    api
      .get<{ data: ProjectKpiItem[] }>(`/projects/${projectId}/kpis`)
      .then((r) => r.data.data),
  addKpi: (
    projectId: string,
    data: { parameterName: string; parameterValue: string },
  ) =>
    api
      .post<{ data: ProjectKpiItem }>(`/projects/${projectId}/kpis`, data)
      .then((r) => r.data.data),
  updateKpi: (
    projectId: string,
    kpiId: number,
    data: { parameterName?: string; parameterValue?: string },
  ) =>
    api
      .patch<{ data: ProjectKpiItem }>(`/projects/${projectId}/kpis/${kpiId}`, data)
      .then((r) => r.data.data),
  deleteKpi: (projectId: string, kpiId: number) =>
    api.delete(`/projects/${projectId}/kpis/${kpiId}`).then((r) => r.data),
  getReports: (projectId: string) =>
    api
      .get<{ data: ProjectMonthlyReport[] }>(`/projects/${projectId}/reports`)
      .then((r) => r.data.data),
  createReport: (projectId: string, data: object) =>
    api
      .post<{ data: ProjectMonthlyReport }>(`/projects/${projectId}/reports`, data)
      .then((r) => r.data.data),
  deleteReport: (projectId: string, reportId: number) =>
    api.delete(`/projects/${projectId}/reports/${reportId}`).then((r) => r.data),
  getContentPlans: (projectId: string) =>
    api
      .get<{ data: ProjectContentPlan[] }>(`/projects/${projectId}/content-plans`)
      .then((r) => r.data.data),
  createContentPlan: (projectId: string, data: object) =>
    api
      .post<{ data: ProjectContentPlan }>(
        `/projects/${projectId}/content-plans`,
        data,
      )
      .then((r) => r.data.data),
  updateContentPlan: (projectId: string, planId: number, data: object) =>
    api
      .put<{ data: ProjectContentPlan }>(
        `/projects/${projectId}/content-plans/${planId}`,
        data,
      )
      .then((r) => r.data.data),
  reviewContentPlan: (
    projectId: string,
    planId: number,
    data: { status: "Approved" | "Revision" | "Rejection"; clientNotes?: string },
  ) =>
    api
      .patch<{ data: ProjectContentPlan }>(
        `/projects/${projectId}/content-plans/${planId}/review`,
        data,
      )
      .then((r) => r.data.data),
  deleteContentPlan: (projectId: string, planId: number) =>
    api
      .delete(`/projects/${projectId}/content-plans/${planId}`)
      .then((r) => r.data),
};

// ─── Tasks ────────────────────────────────────────────────────────
export const tasksApi = {
  getAll: (params?: { projectId?: string; status?: string }) =>
    api.get<{ data: Task[] }>("/tasks", { params }).then((r) => r.data.data),
  getKanban: (
    params?:
      | {
          projectId?: string;
          clientId?: string;
          hideCompletedProjects?: boolean;
          doneDays?: number;
        }
      | string,
  ) => {
    const query = typeof params === "string" ? { projectId: params } : params;
    return api
      .get<{ data: KanbanData }>("/tasks/kanban", { params: query })
      .then((r) => r.data.data);
  },
  create: (data: object) =>
    api.post<{ data: Task }>("/tasks", data).then((r) => r.data.data),
  update: (id: number, data: object) =>
    api.put<{ data: Task }>(`/tasks/${id}`, data).then((r) => r.data.data),
  updateStatus: (id: number, status: string) =>
    api.put<{ data: Task }>(`/tasks/${id}`, { status }).then((r) => r.data.data),
  move: (id: number, status: string, position: number) =>
    api
      .patch<{ data: Task }>(`/tasks/${id}/move`, { status, position })
      .then((r) => r.data.data),
  delete: (id: number) => api.delete(`/tasks/${id}`).then((r) => r.data),
  addChecklist: (taskId: number, title: string) =>
    api
      .post<{ data: TaskChecklistItem }>(`/tasks/${taskId}/checklists`, { title })
      .then((r) => r.data.data),
  updateChecklist: (
    taskId: number,
    itemId: number,
    data: { isDone?: boolean; title?: string },
  ) =>
    api
      .patch<{ data: TaskChecklistItem }>(
        `/tasks/${taskId}/checklists/${itemId}`,
        data,
      )
      .then((r) => r.data.data),
  deleteChecklist: (taskId: number, itemId: number) =>
    api.delete(`/tasks/${taskId}/checklists/${itemId}`).then((r) => r.data),
  getUpcomingDeadlines: (mine?: boolean) =>
    api
      .get<{ data: DeadlineSummaryResponse }>("/tasks/deadlines/upcoming", {
        params: mine ? { mine: true } : undefined,
      })
      .then((r) => r.data.data),
  checkDeadlines: () =>
    api.post("/tasks/check-deadlines").then((r) => r.data.data),
};

// ─── Clients ──────────────────────────────────────────────────────
export const clientsApi = {
  getAll: (q?: string) =>
    api.get<{ data: Client[] }>("/clients", { params: { q } }).then((r) => r.data.data),
  getPaginated: (
    params: { page?: number; limit?: number; q?: string; status?: string },
    signal?: AbortSignal,
  ) =>
    api
      .get<PaginatedResponse<Client>>("/clients", { params, signal })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),
  getById: (id: string) =>
    api.get<{ data: Client }>(`/clients/${id}`).then((r) => r.data.data),
  create: (data: object) =>
    api.post<{ data: Client }>("/clients", data).then((r) => r.data.data),
  update: (id: string, data: object) =>
    api.put<{ data: Client }>(`/clients/${id}`, data).then((r) => r.data.data),
  updateStatus: (id: string, status: string) =>
    api
      .patch<{ data: Client }>(`/clients/${id}/status`, { status })
      .then((r) => r.data.data),
  delete: (id: string) => api.delete(`/clients/${id}`).then((r) => r.data),
  getBrandIdentity: (clientId: string) =>
    api
      .get<{ data: { items: ClientBrandIdentityItem[]; canEdit: boolean } }>(
        `/clients/${clientId}/brand-identity`,
      )
      .then((r) => r.data.data),
  addBrandIdentityItem: (
    clientId: string,
    data: { parameterName: string; parameterValue: string },
  ) =>
    api
      .post<{ data: ClientBrandIdentityItem }>(
        `/clients/${clientId}/brand-identity`,
        data,
      )
      .then((r) => r.data.data),
  updateBrandIdentityItem: (
    clientId: string,
    itemId: number,
    data: { parameterName?: string; parameterValue?: string },
  ) =>
    api
      .patch<{ data: ClientBrandIdentityItem }>(
        `/clients/${clientId}/brand-identity/${itemId}`,
        data,
      )
      .then((r) => r.data.data),
  deleteBrandIdentityItem: (clientId: string, itemId: number) =>
    api
      .delete(`/clients/${clientId}/brand-identity/${itemId}`)
      .then((r) => r.data),
};

// ─── Invoices ─────────────────────────────────────────────────────
export const invoicesApi = {
  getAll: () =>
    api.get<{ data: Invoice[] }>("/invoices").then((r) => r.data.data),
  getPaginated: (
    params: { page?: number; limit?: number; q?: string; status?: string },
    signal?: AbortSignal,
  ) =>
    api
      .get<PaginatedResponse<Invoice>>("/invoices", { params, signal })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),
  getSummary: () =>
    api
      .get<{
        data: { total: number; paid: number; pending: number; paidCount: number };
      }>("/invoices/summary")
      .then((r) => r.data.data),
  create: (data: object) =>
    api.post<{ data: Invoice }>("/invoices", data).then((r) => r.data.data),
  update: (id: string, data: object) =>
    api.put<{ data: Invoice }>(`/invoices/${id}`, data).then((r) => r.data.data),
  markPaid: (id: string) =>
    api.patch<{ data: Invoice }>(`/invoices/${id}/pay`).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/invoices/${id}`).then((r) => r.data),
};

// ─── Services ─────────────────────────────────────────────────────
export const servicesApi = {
  getAll: () =>
    api.get<{ data: Service[] }>("/services").then((r) => r.data.data),
  getById: (id: number) =>
    api.get<{ data: Service }>(`/services/${id}`).then((r) => r.data.data),
  getActiveProjects: (id: number) =>
    api
      .get<{ data: Project[] }>(`/services/${id}/projects`)
      .then((r) => r.data.data),
  create: (data: object) =>
    api.post<{ data: Service }>("/services", data).then((r) => r.data.data),
  update: (id: number, data: object) =>
    api.put<{ data: Service }>(`/services/${id}`, data).then((r) => r.data.data),
  delete: (id: number) => api.delete(`/services/${id}`).then((r) => r.data),
};

// ─── Roles ────────────────────────────────────────────────────────
export const rolesApi = {
  getAll: () => api.get<{ data: Role[] }>("/roles").then((r) => r.data.data),
  getById: (id: number) =>
    api.get<{ data: Role }>(`/roles/${id}`).then((r) => r.data.data),
  create: (data: { name: string; description?: string }) =>
    api.post<{ data: Role }>("/roles", data).then((r) => r.data.data),
  update: (id: number, data: { name?: string; description?: string }) =>
    api.put<{ data: Role }>(`/roles/${id}`, data).then((r) => r.data.data),
  delete: (id: number) => api.delete(`/roles/${id}`).then((r) => r.data),
};

// ─── Portal (User Dashboard) ─────────────────────────────────────
export const portalApi = {
  getSummary: () =>
    api.get<{ data: PortalSummary }>("/portal/summary").then((r) => r.data.data),
  getProjects: () =>
    api.get<{ data: Project[] }>("/portal/projects").then((r) => r.data.data),
  getTasks: () =>
    api.get<{ data: Task[] }>("/portal/tasks").then((r) => r.data.data),
};

// ─── Wallet ───────────────────────────────────────────────────────
export const walletApi = {
  getMyWallet: () =>
    api.get<{ data: WalletResponse }>("/wallet/me").then((r) => r.data.data),
  requestWithdrawal: (data: {
    amount: number;
    paymentMethod: string;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    notes?: string;
    projectItems?: Array<{
      projectId?: string | null;
      projectName: string;
      service?: string | null;
      clientName?: string | null;
      projectBudget?: number | null;
      bonusPercentage?: number | null;
      bonusAmount: number;
      volumeLabel?: string | null;
    }>;
  }) =>
    api
      .post<{ data: WalletWithdrawal }>("/wallet/withdraw", data)
      .then((r) => r.data.data),
  getAllWallets: () =>
    api
      .get<{ data: AdminWalletSummary[] }>("/wallet/all")
      .then((r) => r.data.data),
  getAllWithdrawals: (status?: string) =>
    api
      .get<{ data: WalletWithdrawal[] }>("/wallet/withdrawals", {
        params: status ? { status } : undefined,
      })
      .then((r) => r.data.data),
  processWithdrawal: (
    id: string,
    action: "approve" | "reject",
    adminNotes?: string,
  ) =>
    api
      .patch<{ data: WalletWithdrawal }>(`/wallet/withdrawals/${id}/process`, {
        action,
        adminNotes,
      })
      .then((r) => r.data.data),
  transferToAdmin: (data: {
    targetUserId: string;
    amount: number;
    notes?: string;
  }) => api.post("/wallet/transfer-to-admin", data).then((r) => r.data.data),
  reclaimPendingBonus: (targetUserId: string) =>
    api
      .post("/wallet/reclaim-pending-bonus", { targetUserId })
      .then((r) => r.data.data),
};

// ─── Notifications ────────────────────────────────────────────────
export const notificationsApi = {
  getAll: () =>
    api
      .get<{
        data: { notifications: AppNotification[]; unreadCount: number };
      }>("/notifications")
      .then((r) => r.data.data),
  markAsRead: (id: number) =>
    api.patch(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllAsRead: () =>
    api.patch("/notifications/read-all").then((r) => r.data.data),
};

// ─── Analytics ────────────────────────────────────────────────────
export const analyticsApi = {
  getSummary: (params?: {
    months?: number;
    startMonth?: string;
    endMonth?: string;
  }) =>
    api
      .get<{ data: AnalyticsSummary }>("/analytics/summary", { params })
      .then((r) => r.data.data),
  updateMarketingTarget: (target: number) =>
    api.put("/analytics/marketing-target", { target }).then((r) => r.data.data),
};

// ─── Ratings ──────────────────────────────────────────────────────
export const ratingsApi = {
  getAll: () =>
    api.get<{ data: RatingsResponse }>("/ratings").then((r) => r.data.data),
  submit: (data: {
    invoiceId: string;
    communication: number;
    price: number;
    timeliness: number;
    graphicQuality: number;
    videoQuality: number;
    pmPerformance: number;
    overall: number;
    comment: string;
  }) => api.post("/ratings", data).then((r) => r.data.data),
};

// ─── Coupons ──────────────────────────────────────────────────────
export const couponsApi = {
  getMyCoupons: () =>
    api.get<{ data: ClientCoupon[] }>("/coupons/my").then((r) => r.data.data),
  getTemplates: () =>
    api
      .get<{ data: CouponTemplate[] }>("/coupons/templates")
      .then((r) => r.data.data),
  createTemplate: (data: {
    name: string;
    codePrefix?: string;
    description?: string;
    discountType: "percent" | "fixed";
    discountValue: number;
    minTransaction?: number;
    validDays?: number;
    isAutoRewardOnRating?: boolean;
    isActive?: boolean;
    whatsappNumber?: string;
  }) =>
    api
      .post<{ data: CouponTemplate }>("/coupons/templates", data)
      .then((r) => r.data.data),
  updateTemplate: (id: number, data: Record<string, unknown>) =>
    api
      .patch<{ data: CouponTemplate }>(`/coupons/templates/${id}`, data)
      .then((r) => r.data.data),
  deleteTemplate: (id: number) =>
    api.delete(`/coupons/templates/${id}`).then((r) => r.data),
  getIssued: (params?: { clientId?: string; available?: boolean }) =>
    api
      .get<{ data: ClientCoupon[] }>("/coupons/issued", {
        params: {
          ...(params?.clientId ? { clientId: params.clientId } : {}),
          ...(params?.available ? { available: "true" } : {}),
        },
      })
      .then((r) => r.data.data),
  grantManual: (data: { clientId: string; templateId: number }) =>
    api
      .post<{ data: ClientCoupon }>("/coupons/grant", data)
      .then((r) => r.data.data),
};

// ─── Leaderboard ──────────────────────────────────────────────────
export const leaderboardApi = {
  get: (params?: { month?: string; role?: string }) =>
    api
      .get<{ data: LeaderboardResponse }>("/leaderboard", {
        params: {
          ...(params?.month ? { month: params.month } : {}),
          ...(params?.role ? { role: params.role } : {}),
        },
      })
      .then((r) => r.data.data),
};
