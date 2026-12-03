import { z } from 'zod';

const loginField = z
  .string()
  .trim()
  .min(3, 'Login kamida 3 ta belgidan iborat bo‘lishi kerak')
  .max(40, 'Login juda uzun')
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    'Login faqat lotin harflari, raqam, nuqta (.), pastki chiziq (_) yoki defis (-) dan iborat bo‘lishi kerak'
  );

export const createStaffSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Ism-familiyani kiriting'),
    role: z.string().trim().min(2, 'Lavozimni tanlang'),
    phone: z.string().trim().min(9, 'Telefon raqamni to‘g‘ri kiriting'),
    username: loginField.optional().or(z.literal('')),
    login: loginField.optional().or(z.literal('')),
    password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak').optional(),
    groupAssigned: z.string().optional(),
    salary: z.number().min(0, 'Oylik maosh 0 dan kam bo‘lmasligi kerak'),
    branchId: z.string().optional(),
  }),
});

export const updateStaffSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).optional(),
    role: z.string().trim().min(2).optional(),
    phone: z.string().trim().min(9).optional(),
    username: loginField.optional().or(z.literal('')),
    login: loginField.optional().or(z.literal('')),
    password: z
      .string()
      .min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
      .optional()
      .or(z.literal('')),
    groupAssigned: z.string().optional(),
    salary: z.number().min(0).optional(),
    status: z.enum(['active', 'leave', 'inactive']).optional(),
    branchId: z.string().optional(),
  }),
});
