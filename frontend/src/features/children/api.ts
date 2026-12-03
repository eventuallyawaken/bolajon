import { http } from '@/shared/api/http';
import type { Child, CreateChildInput } from './types';

export const childrenApi = {
  async getChildren(): Promise<Child[]> {
    try {
      const res = await http.get('/children');
      const list = res.data.data || [];
      return list.map((c: any) => ({
        id: c.id,
        fullName: c.fullName,
        initials: c.fullName
          ? c.fullName
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((w: string) => w[0].toUpperCase())
              .join('')
          : 'TB',
        birthDate: c.birthDate || '',
        gender: c.gender || 'male',
        groupName: c.groupName || 'Guruhsiz',
        parentName: c.parentName || 'Noma’lum',
        parentPhone: c.parentPhone || '',
        parentUsername: c.parentUsername || '',
        status: (c.status as 'active' | 'inactive') || 'active',
        registeredDate: c.registeredDate || new Date().toISOString().slice(0, 10),
        monthlyFee: typeof c.monthlyFee === 'number' ? `${c.monthlyFee.toLocaleString()} so‘m` : '1 800 000 so‘m',
        allergies: c.allergies || '',
        dislikedFoods: c.dislikedFoods || '',
        foodNote: c.foodNote || '',
      }));
    } catch {
      return [];
    }
  },

  async createChild(input: CreateChildInput): Promise<Child> {
    const res = await http.post('/children', {
      fullName: input.fullName,
      birthDate: input.birthDate || '2021-01-01',
      gender: input.gender || 'male',
      groupId: input.groupName, // backend can accept group name or ID
      parentName: input.parentName,
      parentPhone: input.parentPhone,
      ...(input.parentUsername?.trim()
        ? { parentUsername: input.parentUsername.trim().toLowerCase() }
        : {}),
      ...(input.parentPassword?.trim()
        ? { parentPassword: input.parentPassword.trim() }
        : {}),
      parentRelation: 'Ota-onasi',
      monthlyFee: 1800000,
      ...(input.allergies?.trim() ? { allergies: input.allergies.trim() } : {}),
      ...(input.dislikedFoods?.trim() ? { dislikedFoods: input.dislikedFoods.trim() } : {}),
      ...(input.foodNote?.trim() ? { foodNote: input.foodNote.trim() } : {}),
    });
    const c = res.data.data;
    return {
      id: c.id,
      fullName: c.fullName,
      initials: c.fullName
        ? c.fullName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((w: string) => w[0].toUpperCase())
            .join('')
        : 'TB',
      birthDate: typeof c.birthDate === 'string' ? c.birthDate : new Date(c.birthDate).toISOString().slice(0, 10),
      gender: c.gender,
      groupName: c.group?.name || input.groupName,
      parentName: input.parentName,
      parentPhone: input.parentPhone,
      parentUsername: c.parentUsername || input.parentUsername?.trim().toLowerCase() || '',
      status: 'active',
      registeredDate: new Date().toISOString().slice(0, 10),
      monthlyFee:
        typeof c.monthlyFee === 'number'
          ? `${c.monthlyFee.toLocaleString()} so‘m`
          : '1 800 000 so‘m',
      allergies: c.allergies || input.allergies || '',
      dislikedFoods: c.dislikedFoods || input.dislikedFoods || '',
      foodNote: c.foodNote || input.foodNote || '',
    };
  },

  async deleteChild(id: string): Promise<string> {
    await http.delete(`/children/${id}`);
    return id;
  },
};
