export interface DashboardKpi {
  id: string;
  label: string;
  value: string;
  subValue: string;
  colorClass?: string;
}

export interface GroupAttendanceRow {
  id: string;
  groupName: string;
  presentCount: number;
  totalCount: number;
  percent: number;
  teacherName?: string;
}

export interface RecentPaymentRow {
  id: string;
  childName: string;
  groupName?: string;
  amount: string;
  method: string;
  time: string;
  status: string;
}

export interface DashboardData {
  hasBranches?: boolean;
  organizationName?: string;
  branchName: string;
  greetingUser: string;
  todayDate: string;
  kpis: DashboardKpi[];
  groupAttendance: GroupAttendanceRow[];
  recentPayments: RecentPaymentRow[];
  financeSummary?: {
    monthlyRevenue: number;
    monthlyExpenses: number;
    pendingReceiptsCount: number;
    pendingReceiptsAmount?: number;
    totalDebt: number;
    netBalance: number;
  };
}

export interface ErpGroup {
  id: string;
  name: string;
  ageRange: string;
  roomNumber: string;
  mainTeacher: string;
  capacity: number;
  currentCount: number;
}

export interface ErpBranch {
  id: string;
  name: string;
  address: string;
  manager: string;
  phone: string;
  capacity: number;
  childrenCount?: number;
  groupsCount?: number;
  status: 'active' | 'maintenance';
}

export interface ErpChild {
  id: string;
  fullName: string;
  birthDate: string;
  gender: 'male' | 'female';
  groupId?: string;
  groupName: string;
  parentName: string;
  parentPhone: string;
  parentUsername?: string;
  monthlyFee: number;
  allergies: string;
  dislikedFoods: string;
  foodNote: string;
  medicalNotes?: string;
  status: string;
}

export interface AdmitChildInput {
  fullName: string;
  birthDate: string;
  gender: 'male' | 'female';
  groupId: string;
  parentName: string;
  parentPhone: string;
  parentUsername?: string;
  parentPassword?: string;
  monthlyFee: number;
  allergies?: string;
  dislikedFoods?: string;
  foodNote?: string;
}

export interface AttendanceRecordItem {
  id: string;
  childId: string;
  childName: string;
  groupName: string;
  isPresent: boolean;
  status: 'present' | 'absent' | 'late' | 'excused';
  temperature: number;
  healthStatus: string;
  notes: string;
  allergies: string[];
  dislikedFoods: string[];
  foodNote: string;
}

export interface StaffPickupItem {
  id: string;
  childId: string;
  childName: string;
  groupId: string;
  groupName: string;
  personName: string;
  relation: string;
  phone: string;
  passportInfo: string;
  photoUrl: string;
  pickupDate: string;
  expectedTime: string;
  notes: string;
  status: 'active' | 'picked_up' | 'cancelled' | string;
  confirmedByName?: string;
}

export interface PaymentCardItem {
  id: string;
  cardType: string;
  bankName: string;
  cardNumber: string;
  cardHolder: string;
  note?: string;
  isActive: boolean;
}

export interface ErpPaymentItem {
  id: string;
  receiptNumber: string;
  childId?: string;
  childName: string;
  groupName: string;
  parentName: string;
  parentPhone: string;
  amount: number;
  baseAmount?: number;
  excusedDaysCount?: number;
  deductionAmount?: number;
  month: string;
  method: string;
  status: 'paid' | 'pending' | 'overdue' | 'rejected' | string;
  paidAt: string;
  receiptImageUrl?: string;
  rejectionReason?: string;
}

export interface PaymentKpisData {
  totalRevenue: number;
  monthlyTarget: number;
  collectedCount: number;
  debtorCount: number;
  totalDebt: number;
  pendingCount: number;
  pendingAmount: number;
  rejectedCount: number;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amount: number;
  recipient: string;
  paymentMethod: string;
  date: string;
  notes?: string;
}

export interface CashSummaryData {
  cashBalance: number;
  bankBalance: number;
  totalSpentThisMonth: number;
}

export interface StockItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  status: 'enough' | 'low' | 'out_of_stock' | string;
}

export interface DailyMenuItem {
  id: string;
  mealType: string;
  dishName: string;
  description: string;
  calories: string;
  time: string;
  ingredients?: { productId?: string; productName?: string; name?: string; amountPerChild: number; unit: string }[];
}

export interface StaffMemberItem {
  id: string;
  fullName: string;
  role: string;
  roleSlug?: string;
  phone: string;
  username?: string;
  groupAssigned?: string;
  salary: number;
  status: 'active' | 'leave' | string;
}

export interface StaffFormInput {
  fullName: string;
  role: string;
  phone: string;
  username?: string;
  password?: string;
  groupAssigned?: string;
  salary: number;
}

export interface KindergartenSettingsData {
  orgName: string;
  phone: string;
  address: string;
  monthlyFee: number;
  autoInvoiceOnFirstDay: boolean;
  sickDayDeductionEnabled: boolean;
  sickDayDeductionMode: 'auto_daily' | 'fixed_amount';
  sickDayFixedAmount: number;
  billingWorkDaysPerMonth: number;
  telegramBotEnabled: boolean;
  autoRemindDebtors: boolean;
  debtReminderDayOfMonth: number;
  directorDailySummaryEnabled: boolean;
  parentDailyReportEnabled: boolean;
  camerasEnabled?: boolean;
  hideCamerasOnWeekends?: boolean;
}

export interface MedicalOverviewResponse {
  todayDate: string;
  kpis: {
    totalChildren: number;
    checkedTodayCount: number;
    flaggedCount: number;
    allergyChildrenCount: number;
    recordsTotalCount: number;
  };
  flaggedAttendances: {
    id: string;
    childId: string;
    childName: string;
    groupName: string;
    temperature: number;
    healthStatus: string;
    notes: string;
  }[];
  allergyChildren: { id: string; fullName: string; groupName: string; allergies: string; medicalNotes: string }[];
  childrenList: { id: string; fullName: string; groupName: string; allergies: string; medicalNotes: string }[];
  recentRecords: {
    id: string;
    childId: string;
    childName: string;
    groupName: string;
    recordType: string;
    description: string;
    checkedAt: string;
  }[];
}
