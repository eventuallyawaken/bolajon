export type HealthStatus =
  | 'healthy'
  | 'cold'
  | 'fever'
  | 'complaint'
  | 'flu'
  | 'quarantine';

export interface AttendanceRecord {
  id: string;
  childId: string;
  childName: string;
  initials: string;
  groupName: string;
  isPresent: boolean;
  status?: 'present' | 'absent' | 'late' | 'excused';
  temperature: number;
  healthStatus: HealthStatus;
  notes: string;
  allergies?: string[];
  dislikedFoods?: string[];
  foodNote?: string;
}

export interface StaffPickupRecord {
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
  confirmedByName: string;
  pickedUpAt?: string;
}

export interface AttendanceGroupSummary {
  total: number;
  present: number;
  absent: number;
  healthChecked: number;
}
