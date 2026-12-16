export interface HandoverPickupRecord {
  id: string;
  childId: string;
  hasParentNotice: boolean;
  personName: string;
  relation: string;
  phone: string;
  passportInfo: string;
  parentPhotoUrl: string;
  handoverPhotoUrl: string;
  pickupDate: string;
  expectedTime: string;
  parentNotes: string;
  handoverNotes: string;
  status: 'active' | 'picked_up' | 'cancelled' | string;
  confirmedByName: string;
  pickedUpAt?: string;
  createdAt: string;
}

export interface HandoverChildItem {
  childId: string;
  childName: string;
  initials: string;
  groupId: string;
  groupName: string;
  primaryParentName: string;
  primaryParentPhone: string;
  isPresentToday: boolean;
  morningNote: string;
  handoverStatus: 'has_notice' | 'picked_up' | 'waiting';
  pendingNotices: HandoverPickupRecord[];
  completedHandovers: HandoverPickupRecord[];
}

export interface CompleteHandoverInput {
  childId: string;
  pickupId?: string;
  date?: string;
  personName: string;
  relation: string;
  phone?: string;
  handoverPhotoUrl?: string;
  handoverNotes?: string;
}
