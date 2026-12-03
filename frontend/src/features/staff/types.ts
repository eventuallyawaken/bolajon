export type StaffRole =
  | 'Tarbiyachi'
  | 'Yordamchi tarbiyachi'
  | 'Hamshira'
  | 'Bosh oshpaz'
  | 'Direktor'
  | 'Bosh hisobchi'
  | 'Qo‘riqchi / Qorovul';

export interface StaffMember {
  id: string;
  fullName: string;
  role: StaffRole;
  roleSlug?: string;
  phone: string;
  username?: string;
  branchId?: string;
  branchName?: string;
  groupAssigned?: string;
  salary: number;
  status: 'active' | 'leave';
  hiredDate: string;
}

export interface CreateStaffInput {
  fullName: string;
  role: StaffRole;
  phone: string;
  username: string;
  password: string;
  groupAssigned?: string;
  salary: number;
}

export interface UpdateStaffInput {
  fullName?: string;
  role?: StaffRole;
  phone?: string;
  username?: string;
  password?: string;
  groupAssigned?: string;
  salary?: number;
  status?: 'active' | 'leave';
}
