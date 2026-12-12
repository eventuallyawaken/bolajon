export type CameraStreamType = 'hls' | 'video' | 'mjpeg' | 'iframe';

export interface CameraItem {
  id: string;
  tenantId?: string;
  branchId?: string | null;
  branchName?: string | null;
  groupId?: string | null;
  groupName?: string | null;
  name: string;
  location: string;
  streamUrl: string;
  streamType: CameraStreamType;
  isActive?: boolean;
  sortOrder?: number;
  createdAt?: string;
}

export interface CreateCameraInput {
  name: string;
  location?: string;
  streamUrl: string;
  streamType: CameraStreamType;
  groupId?: string | null;
  branchId?: string | null;
  isActive?: boolean;
}

export interface StaffCamerasResponse {
  config: {
    camerasEnabled: boolean;
    hideCamerasOnWeekends: boolean;
  };
  isWeekend: boolean;
  cameras: CameraItem[];
}

export interface ParentCamerasResponse {
  status: 'available' | 'weekend' | 'disabled_by_director';
  message: string;
  camerasEnabled: boolean;
  hideCamerasOnWeekends: boolean;
  isWeekend: boolean;
  weekdayShort?: string;
  cameras: CameraItem[];
}
