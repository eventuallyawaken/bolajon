import { z } from 'zod';

const streamUrlSchema = z
  .string()
  .trim()
  .min(4, 'Kamera oqimi havolasini kiriting')
  .refine(
    (val) => /^(https?:\/\/|rtsp:\/\/|\/)/i.test(val),
    'Faqat http://, https://, rtsp:// yoki / bilan boshlanadigan xavfsiz manzillar ruxsat etiladi'
  );

export const streamTypeEnum = z.enum(['hls', 'video', 'mjpeg', 'iframe']);

export const createCameraSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Kamera nomini kiriting (kamida 2 belgi)'),
    location: z.string().trim().max(160).optional().nullable(),
    streamUrl: streamUrlSchema,
    streamType: streamTypeEnum.default('hls'),
    groupId: z.string().trim().min(1).optional().nullable().or(z.literal('')),
    branchId: z.string().trim().min(1).optional().nullable().or(z.literal('')),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

export const updateCameraSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Kamera ID talab qilinadi'),
  }),
  body: z.object({
    name: z.string().trim().min(2).optional(),
    location: z.string().trim().max(160).optional().nullable(),
    streamUrl: streamUrlSchema.optional(),
    streamType: streamTypeEnum.optional(),
    groupId: z.string().trim().min(1).optional().nullable().or(z.literal('')),
    branchId: z.string().trim().min(1).optional().nullable().or(z.literal('')),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

export const deleteCameraSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Kamera ID talab qilinadi'),
  }),
});
