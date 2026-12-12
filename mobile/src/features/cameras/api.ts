import { http } from '../../shared/api/http';
import { useServerConfig } from '../../shared/config/serverConfig';
import type {
  CameraItem,
  CreateCameraInput,
  ParentCamerasResponse,
  StaffCamerasResponse,
} from './types';

const MOCK_CAMERAS: CameraItem[] = [
  {
    id: 'mock-cam-1',
    name: '1-O‘quv xonasi (Demo jonli oqim)',
    location: 'Asosiy bino • 1-qavat',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    streamType: 'hls',
    isActive: true,
    groupName: 'Barcha guruhlar',
  },
  {
    id: 'mock-cam-2',
    name: 'O‘yin maydonchasi (Demo jonli oqim)',
    location: 'Hovli hududi',
    streamUrl: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
    streamType: 'hls',
    isActive: true,
    groupName: 'Barcha guruhlar',
  },
];

export const camerasApi = {
  async getStaffCameras(): Promise<StaffCamerasResponse> {
    if (useServerConfig.getState().useMock) {
      return {
        config: { camerasEnabled: true, hideCamerasOnWeekends: true },
        isWeekend: false,
        cameras: MOCK_CAMERAS,
      };
    }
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
    if (useServerConfig.getState().useMock) {
      return {
        status: 'available',
        message: 'Kameralar faol',
        camerasEnabled: true,
        hideCamerasOnWeekends: true,
        isWeekend: false,
        cameras: MOCK_CAMERAS,
      };
    }
    const res = await http.get('/parent/cameras', {
      params: childId ? { childId } : undefined,
    });
    return res.data.data;
  },
};
