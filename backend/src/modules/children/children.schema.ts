import { z } from 'zod';

const parentLoginField = z
  .string()
  .trim()
  .min(3, 'Ota-ona logini kamida 3 ta belgidan iborat bo‘lishi kerak')
  .max(40, 'Login juda uzun')
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    'Login faqat lotin harflari, raqam, nuqta (.), pastki chiziq (_) yoki defis (-) dan iborat bo‘lishi kerak'
  );

export const createChildSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Bola ismini kiriting'),
    birthDate: z.string().min(1, 'Tug‘ilgan sanani kiriting'),
    gender: z.enum(['male', 'female']).default('male'),
    groupId: z.string().min(1, 'Guruhni tanlang'),
    parentName: z.string().trim().min(2, 'Ota-ona ismini kiriting'),
    parentPhone: z.string().trim().min(9, 'Telefon raqamini kiriting'),
    parentUsername: parentLoginField.optional().or(z.literal('')),
    parentLogin: parentLoginField.optional().or(z.literal('')),
    parentPassword: z
      .string()
      .min(6, 'Ota-ona paroli kamida 6 ta belgidan iborat bo‘lishi kerak')
      .optional()
      .or(z.literal('')),
    parentRelation: z.string().default('Ota-onasi'),
    monthlyFee: z.number().positive().default(1800000),
    allergies: z.string().optional(),
    dislikedFoods: z.string().optional(),
    foodNote: z.string().optional(),
    medicalNotes: z.string().optional(),
    address: z.string().optional(),
  }),
});

export const updateChildSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    fullName: z.string().min(2).optional(),
    birthDate: z.string().optional(),
    gender: z.enum(['male', 'female']).optional(),
    groupId: z.string().optional(),
    monthlyFee: z.number().positive().optional(),
    allergies: z.string().optional(),
    dislikedFoods: z.string().optional(),
    foodNote: z.string().optional(),
    medicalNotes: z.string().optional(),
    status: z.enum(['active', 'inactive']).optional(),
  }),
});
