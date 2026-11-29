import { Injectable } from '@nestjs/common';
import type { UpdateMeInput } from '@mezbon/shared';
import { unauthorized } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';

const ME_SELECT = {
  id: true,
  email: true,
  role: true,
  firstName: true,
  lastName: true,
  patronymic: true,
  phone: true,
  phoneVerifiedAt: true,
  photoUrl: true,
  birthYear: true,
  gender: true,
  languages: { select: { code: true, level: true }, orderBy: { code: 'asc' } },
  // The payout card token stays on the server; the owner only sees the last four digits.
  hostProfile: { omit: { payoutCardToken: true } },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async exists(userId: string): Promise<boolean> {
    return (await this.prisma.user.count({ where: { id: userId } })) > 0;
  }

  /** The signed-in user's own profile. */
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: ME_SELECT });
    if (!user) throw unauthorized();
    const { phoneVerifiedAt, ...rest } = user;
    return { ...rest, phoneVerified: phoneVerifiedAt !== null };
  }

  async update(userId: string, input: UpdateMeInput) {
    const { languages, ...fields } = input;
    await this.prisma.$transaction(async (tx) => {
      // A number that was confirmed by SMS stops being confirmed once it is replaced by hand.
      const replaced = fields.phone !== undefined && (await tx.user.count({ where: { id: userId, phone: fields.phone } })) === 0;
      await tx.user.update({ where: { id: userId }, data: replaced ? { ...fields, phoneVerifiedAt: null } : fields });
      if (languages) {
        await tx.userLanguage.deleteMany({ where: { userId } });
        await tx.userLanguage.createMany({ data: languages.map((l) => ({ userId, ...l })) });
      }
    });
    return this.me(userId);
  }

  async setPhoto(userId: string, photoUrl: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { photoUrl } });
    return this.me(userId);
  }
}
