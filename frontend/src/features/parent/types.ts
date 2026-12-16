export interface ParentVaccination {
  name: string;
  date: string;
  status: 'completed' | 'scheduled';
}

export interface ParentMedicalRecord {
  id: string;
  recordType: string;
  description: string;
  recordedByRole: string;
  checkedAt: string;
}

export interface ParentChild {
  id: string;
  fullName: string;
  birthDate: string;
  gender?: string;
  address?: string;
  status?: string;
  groupId: string;
  groupName: string;
  branchId: string;
  branchName: string;
  allergies: string[];
  dislikedFoods: string[];
  foodNote: string;
  medicalNotes: string;
  monthlyFee: number;
  emergencyPhone: string;
  teacherName: string;
  teacherPhone: string;
  vaccinations: ParentVaccination[];
  medicalRecords?: ParentMedicalRecord[];
}

export interface ParentTodayAttendance {
  status: string;
  isPresent: boolean;
  temperature: number;
  healthStatus: string;
  checkedBy: string;
  checkTime: string;
  notes: string;
}

export interface ParentMonthStats {
  month: string;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  totalDays: number;
}

export interface ParentNotice {
  id: string;
  title: string;
  message: string;
  type: string;
  createdAt: string;
}

export interface ParentChildOverview {
  childId: string;
  date: string;
  todayAttendance: ParentTodayAttendance | null;
  monthStats: ParentMonthStats;
  latestNotification: ParentNotice | null;
}

export interface ParentAttendanceDayRecord {
  id: string;
  date: string;
  status: string;
  isPresent: boolean;
  temperature: number;
  healthStatus: string;
  checkedBy: string;
  checkTime: string;
  notes: string;
}

export interface ParentAttendanceHistory {
  childId: string;
  month: string;
  summary: {
    presentDays: number;
    lateDays: number;
    absentDays: number;
    totalDays: number;
  };
  records: ParentAttendanceDayRecord[];
}

export interface ParentMenuIngredient {
  name: string;
  amountPerChild: number;
  unit: string;
}

export interface ParentMenuMeal {
  id: string;
  mealType: string;
  dishName: string;
  description: string;
  calories: string;
  time: string;
  ingredients: ParentMenuIngredient[];
}

export interface ParentPaymentCard {
  id: string;
  cardType: 'uzcard' | 'humo' | 'visa' | 'mastercard' | 'other' | string;
  bankName: string;
  cardNumber: string;
  cardHolder: string;
  note?: string;
}

export interface ParentPaymentItem {
  id: string;
  receiptNumber: string;
  date: string;
  month: string;
  billingMonth?: string;
  isAutoInvoice?: boolean;
  periodStart?: string;
  periodEnd?: string;
  amount: number;
  baseAmount?: number;
  excusedDaysCount?: number;
  deductionPerDay?: number;
  deductionAmount?: number;
  deductionReason?: string;
  method: string;
  status: string;
  payerName: string;
  childName: string;
  cardSnapshot?: {
    cardType?: string;
    bankName?: string;
    cardHolder?: string;
    last4?: string;
    cardNumberMasked?: string;
  };
  receiptImageUrl?: string;
  rejectionReason?: string;
}

export interface ParentSickDaySummary {
  billingMonth: string;
  sickDayDeductionEnabled: boolean;
  sickDayDeductionMode: 'auto_daily' | 'fixed_amount';
  excusedDaysCount: number;
  deductionPerDay: number;
  deductionAmount: number;
  estimatedPayable: number;
}

export interface ParentPaymentsData {
  balanceOverview: {
    monthlyFee: number;
    payableAmount?: number;
    debtAmount: number;
    pendingAmount?: number;
    lastPaymentDate: string;
    sickDaySummary?: ParentSickDaySummary;
  };
  payments: ParentPaymentItem[];
}

export interface SubmitReceiptInput {
  paymentCardId: string;
  amount: number;
  periodStart: string;
  periodEnd: string;
  month?: string;
  receiptImage: string;
}

export interface PickupAuthorizationRecord {
  id: string;
  childId: string;
  personName: string;
  relation: string;
  phone: string;
  passportInfo: string;
  photoUrl: string;
  handoverPhotoUrl?: string;
  pickupDate: string;
  expectedTime: string;
  notes: string;
  handoverNotes?: string;
  status: 'active' | 'picked_up' | 'cancelled' | string;
  confirmedByName?: string;
  pickedUpAt?: string;
  createdAt: string;
}

export interface CreatePickupInput {
  personName: string;
  relation: string;
  phone: string;
  passportInfo?: string;
  photoUrl?: string;
  pickupDate?: string;
  expectedTime?: string;
  notes?: string;
}

export interface UpdateFoodPreferencesInput {
  allergies?: string;
  dislikedFoods?: string;
  foodNote?: string;
}
