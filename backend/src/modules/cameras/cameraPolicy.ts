export interface CameraFeatureConfig {
  camerasEnabled: boolean;
  hideCamerasOnWeekends: boolean;
}

export function extractCameraConfig(featuresRaw: unknown): CameraFeatureConfig {
  const f = (featuresRaw as Record<string, any>) || {};
  return {
    camerasEnabled: f.camerasEnabled !== undefined ? Boolean(f.camerasEnabled) : true,
    hideCamerasOnWeekends:
      f.hideCamerasOnWeekends !== undefined ? Boolean(f.hideCamerasOnWeekends) : true,
  };
}

export function getTashkentWeekendStatus(referenceDate: Date = new Date()): {
  weekdayShort: string;
  isWeekend: boolean;
} {
  const weekdayShort = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tashkent',
    weekday: 'short',
  }).format(referenceDate);

  const isWeekend = weekdayShort === 'Sat' || weekdayShort === 'Sun';
  return { weekdayShort, isWeekend };
}
