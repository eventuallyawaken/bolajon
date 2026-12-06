import { http } from '@/shared/api/http';
import type {
  CameraItem,
  CreateCameraInput,
  ParentCamerasResponse,
  StaffCamerasResponse,
} from './types';

export const camerasApi = {
  async getStaffCameras(): Promise<StaffCamerasResponse> {
    const res = await http.get('/cameras');
    return res.data.data;
  },

  async createCamera(input: CreateCameraInput): Promise<CameraItem> {
    const res = await http.post('/cameras', input);
    return res.data.data;
  },

  async updateCamera(id: string, input: Partial<CreateCameraInput>): Promise<CameraItem> {
    const res = await http.patch(`/cameras/${id}`, input);
    return res.data.data;
  },

  async deleteCamera(id: string): Promise<void> {
    await http.delete(`/cameras/${id}`);
  },

  async getParentCameras(childId?: string): Promise<ParentCamerasResponse> {
    const res = await http.get('/parent/cameras', {
      params: childId ? { childId } : undefined,
    });
    return res.data.data;
  },
};
