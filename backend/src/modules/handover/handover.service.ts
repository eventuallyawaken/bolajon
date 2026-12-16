import { prisma } from '../../config/db.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { getTashkentNow } from '../telegram/telegram.formatters.js';

function makeInitials(fullName: string): string {
  const parts = fullName.split(' ').filter(Boolean).slice(0, 2);
  return parts.length > 0 ? parts.map((w) => w[0].toUpperCase()).join('') : 'TB';
}

function serializePickupRecord(p: {
  id: string;
  childId: string;
  createdByUserId: string | null;
  personName: string;
  relation: string;
  phone: string;
  passportInfo: string | null;
  photoUrl: string | null;
  handoverPhotoUrl: string | null;
  handoverNotes: string | null;
  pickupDate: string;
  expectedTime: string | null;
  notes: string | null;
  status: string;
  confirmedByName: string | null;
  pickedUpAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: p.id,
    childId: p.childId,
    hasParentNotice: Boolean(p.createdByUserId || p.passportInfo || p.expectedTime || p.notes),
    personName: p.personName,
    relation: p.relation,
    phone: p.phone,
    passportInfo: p.passportInfo || '',
    parentPhotoUrl: p.photoUrl || '',
    handoverPhotoUrl: p.handoverPhotoUrl || '',
    pickupDate: p.pickupDate,
    expectedTime: p.expectedTime || '',
    parentNotes: p.notes || '',
    handoverNotes: p.handoverNotes || '',
    status: p.status,
    confirmedByName: p.confirmedByName || '',
    pickedUpAt: p.pickedUpAt ? p.pickedUpAt.toISOString() : undefined,
    createdAt: p.createdAt.toISOString(),
  };
}

export const handoverService = {
  async getHandoverQueue(
    tenantId: string,
    opts: { groupId?: string; date?: string; branchId?: string }
  ) {
    const targetDate = opts.date || getTashkentNow().dateStr;
    const isAllGroups = !opts.groupId || opts.groupId === 'all';

    const children = await prisma.child.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(!isAllGroups ? { groupId: opts.groupId } : {}),
        ...(opts.branchId ? { branchId: opts.branchId } : {}),
      },
      include: {
        group: { select: { id: true, name: true } },
        parents: {
          include: { parent: { select: { id: true, fullName: true, phone: true } } },
        },
        attendances: {
          where: { date: targetDate },
          take: 1,
          select: { isPresent: true, status: true, notes: true },
        },
        pickupAuthorizations: {
          where: {
            pickupDate: targetDate,
            status: { not: 'cancelled' },
          },
          orderBy: [{ status: 'asc' }, { pickedUpAt: 'desc' }, { updatedAt: 'desc' }, { createdAt: 'desc' }],
        },
      },
      orderBy: [{ group: { name: 'asc' } }, { fullName: 'asc' }],
    });

    return children.map((child) => {
      const primaryParent = child.parents[0]?.parent;
      const att = child.attendances[0];
      const serialized = child.pickupAuthorizations.map(serializePickupRecord);
      const pendingNotices = serialized.filter((p) => p.status === 'active');
      const completedHandovers = serialized.filter((p) => p.status === 'picked_up');

      let handoverStatus: 'has_notice' | 'picked_up' | 'waiting' = 'waiting';
      if (pendingNotices.length > 0) {
        handoverStatus = 'has_notice';
      } else if (completedHandovers.length > 0) {
        handoverStatus = 'picked_up';
      }

      return {
        childId: child.id,
        childName: child.fullName,
        initials: makeInitials(child.fullName),
        groupId: child.group?.id || '',
        groupName: child.group?.name || 'Guruhsiz',
        primaryParentName: primaryParent?.fullName || 'Ota-ona',
        primaryParentPhone: primaryParent?.phone || '',
        isPresentToday: att ? att.isPresent : true,
        morningNote: att?.notes || '',
        handoverStatus,
        pendingNotices,
        completedHandovers,
      };
    });
  },

  async completeHandover(
    tenantId: string,
    actorUserId: string,
    actorName: string,
    input: {
      childId: string;
      pickupId?: string;
      date?: string;
      personName: string;
      relation: string;
      phone?: string;
      handoverPhotoUrl?: string;
      handoverNotes?: string;
    }
  ) {
    const child = await prisma.child.findFirst({
      where: { id: input.childId, tenantId, deletedAt: null },
      select: { id: true, fullName: true },
    });
    if (!child) {
      throw new NotFoundError('Tarbiyalanuvchi topilmadi');
    }

    const { dateStr, timeStr } = getTashkentNow();
    const pickupDate = input.date || dateStr;
    const now = new Date();
    const cleanedPhoto = input.handoverPhotoUrl?.trim() || null;
    const cleanedNote = input.handoverNotes?.trim() || null;

    let savedRecord;

    if (input.pickupId) {
      const existing = await prisma.pickupAuthorization.findFirst({
        where: { id: input.pickupId, tenantId, childId: child.id },
      });
      if (!existing) {
        throw new NotFoundError('Olib ketish eslatmasi topilmadi');
      }
      if (existing.status === 'cancelled') {
        throw new BadRequestError('Bu olib ketish eslatmasi ota-ona tomonidan bekor qilingan');
      }

      savedRecord = await prisma.pickupAuthorization.update({
        where: { id: existing.id },
        data: {
          personName: input.personName.trim() || existing.personName,
          relation: input.relation.trim() || existing.relation,
          phone: input.phone?.trim() || existing.phone,
          handoverPhotoUrl: cleanedPhoto ?? existing.handoverPhotoUrl,
          handoverNotes: cleanedNote ?? existing.handoverNotes,
          status: 'picked_up',
          confirmedByUserId: actorUserId,
          confirmedByName: actorName,
          pickedUpAt: now,
        },
      });
    } else {
      savedRecord = await prisma.pickupAuthorization.create({
        data: {
          tenantId,
          childId: child.id,
          createdByUserId: null,
          personName: input.personName.trim(),
          relation: input.relation.trim() || 'Ota-onasi',
          phone: input.phone?.trim() || '',
          pickupDate,
          handoverPhotoUrl: cleanedPhoto,
          handoverNotes: cleanedNote,
          status: 'picked_up',
          confirmedByUserId: actorUserId,
          confirmedByName: actorName,
          pickedUpAt: now,
        },
      });
    }

    const noteLine = cleanedNote ? ` Izoh: ${cleanedNote}.` : '';
    const phonePart = savedRecord.phone ? `, tel: ${savedRecord.phone}` : '';

    await notificationsService.notifyChildParents(tenantId, child.id, {
      title: `Bola topshirildi: ${child.fullName}`,
      message: `${child.fullName} soat ${timeStr} da ${savedRecord.personName} (${savedRecord.relation}${phonePart}) ga topshirildi.${noteLine} Topshirdi: ${actorName}.`,
      type: 'success',
      link: '/parent',
      category: 'attendance',
      photoUrl: savedRecord.handoverPhotoUrl || savedRecord.photoUrl || undefined,
    });

    return serializePickupRecord(savedRecord);
  },

  async updateHandoverNote(
    tenantId: string,
    pickupId: string,
    input: { handoverNotes?: string; handoverPhotoUrl?: string }
  ) {
    const existing = await prisma.pickupAuthorization.findFirst({
      where: { id: pickupId, tenantId },
    });
    if (!existing) {
      throw new NotFoundError('Topshirish yozuvi topilmadi');
    }

    const updated = await prisma.pickupAuthorization.update({
      where: { id: existing.id },
      data: {
        handoverNotes: input.handoverNotes?.trim() || null,
        ...(input.handoverPhotoUrl !== undefined
          ? { handoverPhotoUrl: input.handoverPhotoUrl.trim() || null }
          : {}),
      },
    });

    return serializePickupRecord(updated);
  },

  async saveBatchHandover(
    tenantId: string,
    actorUserId: string,
    actorName: string,
    input: {
      date?: string;
      records: {
        childId: string;
        pickupId?: string;
        isPickedUp: boolean;
        personName?: string;
        relation?: string;
        phone?: string;
        handoverNotes?: string;
        handoverPhotoUrl?: string;
      }[];
    }
  ) {
    const { dateStr, timeStr } = getTashkentNow();
    const targetDate = input.date || dateStr;
    const now = new Date();
    let updatedCount = 0;

    const children = await prisma.child.findMany({
      where: {
        tenantId,
        deletedAt: null,
        id: { in: input.records.map((r) => r.childId) },
      },
      include: {
        parents: { include: { parent: { select: { fullName: true, phone: true } } } },
      },
    });
    const childMap = new Map(children.map((c) => [c.id, c]));

    for (const rec of input.records) {
      const child = childMap.get(rec.childId);
      if (!child) continue;
      const primaryParent = child.parents[0]?.parent;
      const defaultPersonName = rec.personName?.trim() || primaryParent?.fullName || 'Ota-onasi';
      const defaultRelation = rec.relation?.trim() || 'Ota-onasi';
      const defaultPhone = rec.phone?.trim() ?? (primaryParent?.phone || '');
      const cleanedNotes = rec.handoverNotes?.trim() || null;
      const cleanedPhoto = rec.handoverPhotoUrl?.trim() || undefined;

      const existing = rec.pickupId
        ? await prisma.pickupAuthorization.findFirst({
            where: { id: rec.pickupId, tenantId, childId: child.id },
          })
        : await prisma.pickupAuthorization.findFirst({
            where: {
              tenantId,
              childId: child.id,
              pickupDate: targetDate,
              status: { not: 'cancelled' },
            },
            orderBy: { createdAt: 'desc' },
          });

      if (rec.isPickedUp) {
        if (existing) {
          const wasPickedUp = existing.status === 'picked_up';
          const changed =
            !wasPickedUp ||
            (existing.handoverNotes || '') !== (cleanedNotes || '') ||
            (cleanedPhoto !== undefined && (existing.handoverPhotoUrl || '') !== cleanedPhoto);

          if (changed) {
            const saved = await prisma.pickupAuthorization.update({
              where: { id: existing.id },
              data: {
                status: 'picked_up',
                handoverNotes: cleanedNotes,
                ...(cleanedPhoto !== undefined ? { handoverPhotoUrl: cleanedPhoto || null } : {}),
                ...(wasPickedUp
                  ? {}
                  : {
                      confirmedByUserId: actorUserId,
                      confirmedByName: actorName,
                      pickedUpAt: now,
                    }),
              },
            });
            updatedCount += 1;

            if (!wasPickedUp) {
              const noteLine = cleanedNotes ? ` Izoh: ${cleanedNotes}.` : '';
              await notificationsService.notifyChildParents(tenantId, child.id, {
                title: `Bola topshirildi: ${child.fullName}`,
                message: `${child.fullName} soat ${timeStr} da ${saved.personName} (${saved.relation}) ga topshirildi.${noteLine} Topshirdi: ${actorName}.`,
                type: 'success',
                link: '/parent',
                category: 'attendance',
                photoUrl: saved.handoverPhotoUrl || saved.photoUrl || undefined,
              });
            }
          }
        } else {
          const created = await prisma.pickupAuthorization.create({
            data: {
              tenantId,
              childId: child.id,
              createdByUserId: null,
              personName: defaultPersonName,
              relation: defaultRelation,
              phone: defaultPhone,
              pickupDate: targetDate,
              handoverPhotoUrl: cleanedPhoto || null,
              handoverNotes: cleanedNotes,
              status: 'picked_up',
              confirmedByUserId: actorUserId,
              confirmedByName: actorName,
              pickedUpAt: now,
            },
          });
          updatedCount += 1;

          const noteLine = cleanedNotes ? ` Izoh: ${cleanedNotes}.` : '';
          await notificationsService.notifyChildParents(tenantId, child.id, {
            title: `Bola topshirildi: ${child.fullName}`,
            message: `${child.fullName} soat ${timeStr} da ${created.personName} (${created.relation}) ga topshirildi.${noteLine} Topshirdi: ${actorName}.`,
            type: 'success',
            link: '/parent',
            category: 'attendance',
            photoUrl: created.handoverPhotoUrl || undefined,
          });
        }
      } else if (existing) {
        const isParentNotice = Boolean(
          existing.createdByUserId || existing.passportInfo || existing.expectedTime || existing.notes
        );
        if (isParentNotice) {
          // Revert parent notice back to active/waiting and keep note if any
          if (existing.status !== 'active' || (existing.handoverNotes || '') !== (cleanedNotes || '')) {
            await prisma.pickupAuthorization.update({
              where: { id: existing.id },
              data: {
                status: 'active',
                confirmedByUserId: null,
                confirmedByName: null,
                pickedUpAt: null,
                handoverNotes: cleanedNotes,
              },
            });
            updatedCount += 1;
          }
        } else if (cleanedNotes || cleanedPhoto) {
          // Keep as active draft if note or photo exists
          await prisma.pickupAuthorization.update({
            where: { id: existing.id },
            data: {
              status: 'active',
              confirmedByUserId: null,
              confirmedByName: null,
              pickedUpAt: null,
              handoverNotes: cleanedNotes,
              ...(cleanedPhoto !== undefined ? { handoverPhotoUrl: cleanedPhoto || null } : {}),
            },
          });
          updatedCount += 1;
        } else if (existing.status === 'picked_up') {
          await prisma.pickupAuthorization.delete({ where: { id: existing.id } });
          updatedCount += 1;
        }
      } else if (cleanedNotes || cleanedPhoto) {
        await prisma.pickupAuthorization.create({
          data: {
            tenantId,
            childId: child.id,
            createdByUserId: null,
            personName: defaultPersonName,
            relation: defaultRelation,
            phone: defaultPhone,
            pickupDate: targetDate,
            handoverPhotoUrl: cleanedPhoto || null,
            handoverNotes: cleanedNotes,
            status: 'active',
          },
        });
        updatedCount += 1;
      }
    }

    return { savedCount: updatedCount };
  },
};
