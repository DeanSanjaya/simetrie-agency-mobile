// ─── Core Domain Types ─────────────────────────────────────────────
export type View =
  | 'Overview'
  | 'Projects'
  | 'Kanban'
  | 'Clients'
  | 'Invoices'
  | 'Analytics'
  | 'Team'
  | 'Services'
  | 'Roles'
  | 'MyDashboard'
  | 'Wallet';

export type ProjectStatus = 'On track' | 'At risk' | 'Review' | 'Completed' | 'On hold';
export type TaskStatus = 'Todo' | 'In progress' | 'On review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';
export type DocumentType = 'invoice' | 'work_order';
export type DiscountType = 'none' | 'percent' | 'fixed';

export interface UserProfile {
  id: string;
  name: string;
  contactName?: string;
  email: string;
  role: string;
  logoUrl?: string | null;
  avatarUrl?: string | null;
  mandiriAccountNumber?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ClientStatus =
  | 'contacted'
  | 'contract sent'
  | 'follow up'
  | 'negosiasion'
  | 'unresponsive'
  | 'deal'
  | 'lost';

export interface Client {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone?: string;
  status?: ClientStatus;
  notes?: string;
  source?: string | null;
  acquisitionUserId?: string | null;
  logoUrl?: string | null;
  hasPassword?: boolean;
  totalValue: number;
  joinedAt?: string;
  createdAt?: string;
}

export interface ClientBrandIdentityItem {
  id: number;
  clientId: string;
  parameterName: string;
  parameterValue: string;
  sortOrder: number;
  updatedById?: string | null;
  updatedBy?: { id: string; name: string } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectKpiItem {
  id: number;
  projectId: string;
  parameterName: string;
  parameterValue: string;
  sortOrder: number;
  updatedById?: string | null;
  updatedBy?: { id: string; name: string } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectMember {
  id?: number;
  projectId?: string;
  userId: string;
  user?: { id: string; name: string; email: string; role: string; avatarUrl?: string | null };
  roleId?: number | null;
  role?: { id: number; name: string };
  isPic: boolean;
  bonusPercentage: number;
  bonusAmount: number;
  taskRole?: string | null;
}

export interface ProjectDeduction {
  id?: number;
  name: string;
  amount: number;
}

export interface Project {
  id: string;
  name: string;
  clientId?: string | null;
  client?: { id: string; name: string };
  invoiceId?: string | null;
  isInternal?: boolean;
  invoice?: {
    id: string;
    invoiceNumber: string;
    service?: string | null;
    amount: number;
    documentUrl?: string | null;
    documentName?: string | null;
  };
  service: string;
  progress: number;
  dueDate?: string | null;
  status: ProjectStatus;
  budget: number;
  grossBudget?: number | null;
  bonusDistributed?: boolean;
  description?: string;
  members?: ProjectMember[];
  deductions?: ProjectDeduction[];
  kpis?: ProjectKpiItem[];
  tasks?: Task[];
}

export type DeliverableCategory = 'Design' | 'Development' | 'Document' | 'Staging' | 'Other';

export interface ProjectDeliverable {
  id: number;
  projectId: string;
  title: string;
  url: string;
  category: DeliverableCategory;
  description?: string | null;
  createdById?: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt?: string;
}

export type CommentStatusTag = 'note' | 'feedback' | 'revision' | 'approved';

export interface ProjectComment {
  id: number;
  projectId: string;
  authorType: 'user' | 'client';
  authorId: string;
  authorName: string;
  authorRole: string;
  message: string;
  statusTag: CommentStatusTag;
  createdAt: string;
  updatedAt?: string;
}

export type TimelineStatus = 'Planned' | 'In Progress' | 'Done';

export interface ProjectTimeline {
  id: number;
  projectId: string;
  title: string;
  phase: string;
  startDate: string;
  endDate: string;
  color: string;
  status: TimelineStatus;
  notes?: string | null;
  createdById?: string | null;
  createdByName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectMonthlyReport {
  id: number;
  projectId: string;
  title: string;
  reportMonth: number;
  reportYear: number;
  summary?: string | null;
  documentUrl: string;
  documentName?: string | null;
  uploadedById?: string | null;
  uploadedByName: string;
  createdAt: string;
  updatedAt?: string;
}

export type ContentPlanStatus =
  | 'Rejection'
  | 'On Review'
  | 'Revision'
  | 'Approved';

export interface ProjectContentPlan {
  id: number;
  projectId: string;
  title: string;
  publishDate: string;
  platform: string;
  contentFormat: string;
  contentPillar?: string | null;
  objective?: string | null;
  caption?: string | null;
  visualBrief?: string | null;
  referenceUrl?: string | null;
  status: ContentPlanStatus;
  clientNotes?: string | null;
  createdById?: string | null;
  createdByName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskChecklistItem {
  id: number;
  taskId: number;
  title: string;
  isDone: boolean;
  position: number;
  createdAt?: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  projectId: string;
  project?: {
    id: string;
    name: string;
    clientId?: string;
    client?: { id: string; name: string };
    status?: string;
    progress?: number;
  };
  assignee: string;
  dueDate?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  attachmentUrl?: string | null;
  resultUrl?: string | null;
  checklists?: TaskChecklistItem[];
}

export type InvoiceDetailEntry = string | { text: string; price?: number };

export interface InvoiceItem {
  id?: number;
  invoiceId?: string;
  serviceName: string;
  description?: string | null;
  details?: InvoiceDetailEntry[] | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  documentType?: DocumentType;
  clientId: string;
  client?: { id: string; name: string; contactName?: string; email?: string };
  projectId?: string | null;
  project?: { id: string; name: string };
  assignedProject?: { id: string; name: string } | null;
  projects?: Array<{
    id: string;
    name: string;
    service: string;
    grossBudget?: number | null;
    budget: number;
    status: string;
  }>;
  items?: InvoiceItem[];
  service?: string | null;
  subtotal?: number;
  discountType?: DiscountType;
  discountValue?: number;
  discountAmount?: number;
  taxPercent?: number;
  taxAmount?: number;
  amount: number;
  allocatedBudget?: number;
  remainingBudget?: number;
  dueDate?: string | null;
  status: InvoiceStatus;
  notes?: string;
  documentUrl?: string | null;
  documentName?: string | null;
  couponId?: number | null;
  couponCode?: string | null;
  rating?: InvoiceRating | null;
  createdAt?: string;
}

export type CouponDiscountType = 'percent' | 'fixed';
export type ClientCouponStatus = 'Available' | 'Used' | 'Expired';
export type ClientCouponSource = 'rating_reward' | 'manual';

export interface CouponTemplate {
  id: number;
  name: string;
  codePrefix: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minTransaction: number;
  validDays: number;
  isAutoRewardOnRating: boolean;
  isActive: boolean;
  whatsappNumber?: string | null;
  createdBy?: { id: string; name: string } | null;
  createdAt?: string;
}

export interface ClientCoupon {
  id: number;
  code: string;
  templateId?: number | null;
  clientId: string;
  source: ClientCouponSource;
  sourceRatingId?: number | null;
  title: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minTransaction: number;
  whatsappNumber?: string | null;
  status: ClientCouponStatus;
  expiresAt?: string | null;
  usedAt?: string | null;
  usedInvoiceId?: string | null;
  client?: { id: string; name: string; email?: string } | null;
  usedInvoice?: { id: string; invoiceNumber: string } | null;
  issuedBy?: { id: string; name: string } | null;
  createdAt?: string;
}

export interface InvoiceRating {
  id: number;
  invoiceId: string;
  clientId: string;
  communication: number;
  price: number;
  timeliness: number;
  graphicQuality: number;
  videoQuality: number;
  pmPerformance: number;
  overall: number;
  comment: string;
  createdAt?: string;
  updatedAt?: string;
  client?: { id: string; name: string; contactName?: string };
  invoice?: {
    id: string;
    invoiceNumber: string;
    documentType?: string;
    service?: string | null;
    amount: number;
    createdAt?: string;
    projects?: Array<{ id: string; name: string; service: string; status: string }>;
  };
}

export interface InvoiceRatingsSummary {
  totalRatings: number;
  communication: number;
  price: number;
  timeliness: number;
  graphicQuality: number;
  videoQuality: number;
  pmPerformance: number;
  overall: number;
}

export interface RatingsResponse {
  ratings: InvoiceRating[];
  summary: InvoiceRatingsSummary;
}

export interface Wallet {
  id: number;
  userId: string;
  balance: number;
  reservedBalance?: number;
  availableBalance?: number;
  pendingBonusTotal?: number;
  createdAt?: string;
}

export interface PendingBonusItem {
  id: number;
  projectId: string;
  projectName: string;
  clientName?: string | null;
  projectStatus: string;
  projectProgress: number;
  isPic: boolean;
  taskRole?: string | null;
  bonusPercentage: number;
  bonusAmount: number;
  createdAt?: string;
}

export type WithdrawalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface WalletWithdrawalProjectItem {
  projectId?: string | null;
  projectName: string;
  service?: string | null;
  clientName?: string | null;
  projectBudget?: number | null;
  bonusPercentage?: number | null;
  bonusAmount: number;
  volumeLabel?: string | null;
}

export interface WalletWithdrawal {
  id: string;
  walletId: number;
  userId: string;
  user?: { id: string; name: string; email: string; role: string; avatarUrl?: string | null };
  amount: number;
  paymentMethod: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  notes?: string | null;
  projectItems?: WalletWithdrawalProjectItem[] | null;
  status: WithdrawalStatus;
  adminNotes?: string | null;
  processedById?: string | null;
  processedBy?: { id: string; name: string } | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  walletId: number;
  userId: string;
  projectId?: string | null;
  project?: {
    id: string;
    name: string;
    budget: number;
    grossBudget?: number | null;
    service?: string | null;
    client?: { id: string; name: string } | null;
  };
  type: 'credit' | 'debit';
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface AdminWalletSummary {
  id: number;
  userId: string;
  balance: number;
  reservedBalance: number;
  availableBalance: number;
  pendingBonusTotal: number;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive?: boolean;
    mandiriAccountNumber?: string | null;
  };
}

export interface AppNotification {
  id: number;
  recipientType?: 'user' | 'client';
  userId?: string | null;
  clientId?: string | null;
  title: string;
  message: string;
  type: 'invoice' | 'project' | 'bonus' | 'task' | 'deadline' | 'info';
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface MarketingMonthSummary {
  month: string;
  revenue: number;
  targetAmount: number;
  targetReached: boolean;
  remainingToTarget: number;
  bonusRate: number;
  earnedBonus: number;
  invoiceCount: number;
}

export interface MarketingBonusSummary {
  monthlyTarget: number;
  bonusRatePercent: number;
  currentMonth: string;
  currentMonthRevenue: number;
  currentMonthRemaining: number;
  currentMonthTargetReached: boolean;
  currentMonthEarnedBonus: number;
  totalEarnedBonus: number;
  totalWithdrawnBonus: number;
  availableMarketingBonus: number;
  monthlyBreakdown: MarketingMonthSummary[];
}

export interface WalletResponse {
  hasWallet: boolean;
  message?: string;
  userProfile?: {
    name: string;
    role?: string;
    mandiriAccountNumber?: string | null;
  };
  wallet: Wallet | null;
  totalIncome: number;
  totalWithdrawn?: number;
  pendingBonuses?: PendingBonusItem[];
  transactions: WalletTransaction[];
  withdrawals?: WalletWithdrawal[];
  marketingSummary?: MarketingBonusSummary | null;
}

export interface KanbanData {
  todo: Task[];
  inProgress: Task[];
  onReview: Task[];
  done: Task[];
}

export interface Service {
  id: number;
  name: string;
  description: string;
  icon: string;
  bgClass?: string;
  iconClass?: string;
  activeProjectsCount: number;
}

export interface DashboardSummary {
  activeProjects: number;
  totalProjects: number;
  tasksDueSoon: number;
  tasksCompleted: number;
  outstandingInvoices: number;
  paidRevenue: number;
  totalRevenue: number;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  roleId?: number | null;
  mandiriAccountNumber?: string | null;
  avatarUrl?: string | null;
  isActive?: boolean;
  joinedAt?: string;
  createdAt?: string;
  roleInfo?: { id: number; name: string };
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

export interface PortalSummary {
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  onReviewTasks: number;
  doneTasks: number;
  totalProjects: number;
  completionRate: number;
}

export interface DeadlineTaskSummary {
  id: number;
  title: string;
  projectId: string;
  projectName: string;
  assignee: string | null;
  status: string;
  priority: string;
  dueDate: string;
  daysDiff: number;
  urgency: 'overdue' | 'due_today' | 'due_tomorrow';
}

export interface DeadlineSummaryResponse {
  overdue: DeadlineTaskSummary[];
  dueSoon: DeadlineTaskSummary[];
  totalAlerts: number;
}

export interface AnalyticsSummary {
  monthlyTarget?: number;
  kpis: {
    totalInvoiceAmount: number;
    paidInvoiceAmount: number;
    pendingInvoiceAmount: number;
    overdueInvoiceCount: number;
    totalProjects: number;
    completedProjects: number;
    totalGrossBudget: number;
    totalNetBudget: number;
    totalDeductions: number;
    distributedBonusTotal: number;
    pendingBonusTotal: number;
  };
  monthlyTrend: Array<{
    monthKey: string;
    label: string;
    grossRevenue: number;
    deductions: number;
    netBudget: number;
    bonusAllocated: number;
    invoicePaid: number;
    projectCount: number;
  }>;
  serviceBreakdown: Array<{
    service: string;
    projectCount: number;
    activeCount: number;
    completedCount: number;
    totalGross: number;
    totalNet: number;
    avgProgress: number;
  }>;
  teamPerformance: Array<{
    userId: string;
    name: string;
    role: string;
    activeProjects: number;
    totalProjects: number;
    totalTasks: number;
    doneTasks: number;
    overdueTasks: number;
    bonusEarned: number;
  }>;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  totalDone: number;
  highDone: number;
  internalDone: number;
  dueDateCount: number;
  onTimeCount: number;
  earlyBirdCount: number;
  projectCount: number;
  onTimeRate: number;
}

export interface LeaderboardAwards {
  mostPunctual: LeaderboardEntry | null;
  heavyLifter: LeaderboardEntry | null;
  topFinisher: LeaderboardEntry | null;
  internalHero: LeaderboardEntry | null;
  earlyBird: LeaderboardEntry | null;
}

export interface LeaderboardTeamStats {
  totalTasksDone: number;
  totalHighDone: number;
  totalInternalDone: number;
  avgOnTimeRate: number;
  activeTalents: number;
}

export interface LeaderboardResponse {
  period: {
    month: string;
    minTasksForPunctual: number;
  };
  availableRoles: string[];
  teamStats?: LeaderboardTeamStats;
  awards: LeaderboardAwards;
  entries: LeaderboardEntry[];
}
