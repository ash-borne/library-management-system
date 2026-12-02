import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { TRANSACTION_CONFLICT, isPrismaError } from '../prisma/prisma-errors';
import { CreateBookingDto } from './dto/create-booking.dto';

const MINUTE = 60 * 1000;
const MIN_LENGTH = 15 * MINUTE;
const MAX_LENGTH = 4 * 60 * MINUTE;

const include = {
  space: { select: { id: true, name: true, capacity: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);
    const length = end.getTime() - start.getTime();

    if (length <= 0) {
      throw new BadRequestException('endTime must be after startTime');
    }
    if (start < new Date()) {
      throw new BadRequestException('startTime cannot be in the past');
    }
    if (length < MIN_LENGTH || length > MAX_LENGTH) {
      throw new BadRequestException('A booking must last between 15 minutes and 4 hours');
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) {
      throw new BadRequestException(`No space with id ${dto.spaceId}`);
    }

    try {
      // Check and create in one serializable transaction, so two people
      // booking the same slot at the same moment cannot both succeed
      return await this.prisma.$transaction(
        async (tx) => {
          // Two time ranges overlap when each starts before the other ends
          const clash = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: 'CONFIRMED',
              startTime: { lt: end },
              endTime: { gt: start },
            },
          });
          if (clash) {
            throw new ConflictException(
              `${space.name} is already booked for part of that time`,
            );
          }

          return tx.booking.create({
            data: { spaceId: dto.spaceId, userId, startTime: start, endTime: end },
            include,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          // The hosted database is far away, so allow more than the default 5 s
          maxWait: 10_000,
          timeout: 15_000,
        },
      );
    } catch (error) {
      if (isPrismaError(error, TRANSACTION_CONFLICT)) {
        throw new ConflictException(
          `${space.name} was just booked by someone else. Please choose another time.`,
        );
      }
      throw error;
    }
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include,
      orderBy: { startTime: 'desc' },
    });
  }

  // Admin view: every booking, optionally for one space, soonest first
  findAll(spaceId?: number) {
    return this.prisma.booking.findMany({
      where: spaceId ? { spaceId } : {},
      include,
      orderBy: { startTime: 'asc' },
    });
  }

  // The person who booked, or a librarian, can cancel a booking that has not ended
  async cancel(id: number, user: AuthUser) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }
    if (booking.userId !== user.id && user.role !== 'LIBRARIAN') {
      throw new ForbiddenException('You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('This booking is already cancelled');
    }
    if (booking.endTime < new Date()) {
      throw new BadRequestException('A booking that has ended cannot be cancelled');
    }
    return this.prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include,
    });
  }

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }
}
