import { z } from 'zod';

export const handoverQueueQuerySchema = z.object({
  query: z.object({
    groupId: z.string().optional(),
    date: z.string().optional(),
    branchId: z.string().optional(),
  }),
});

export const completeHandoverSchema = z.object({
  body: z.object({
    childId: z.string().min(1, 'Bolani tanlang'),
    pickupId: z.string().optional(),
    date: z.string().optional(),
    personName: z.string().trim().min(2, 'Olib ketuvchi ismini kiriting'),
    relation: z.string().trim().min(1).default('Ota-onasi'),
    phone: z.string().trim().optional().default(''),
    handoverPhotoUrl: z.string().max(2_500_000, 'Rasm hajmi juda katta').optional(),
    handoverNotes: z.string().trim().max(1000).optional(),
  }),
});

export const updateHandoverNoteSchema = z.object({
  body: z.object({
    handoverNotes: z.string().trim().max(1000).default(''),
    handoverPhotoUrl: z.string().max(2_500_000, 'Rasm hajmi juda katta').optional(),
  }),
});
