import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TRANSACTION_CONFLICT, isPrismaError } from '../prisma/prisma-errors';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

export const LOAN_DAYS = 14;
export const FINE_PER_DAY = 10; // KES for each day late
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// The statuses a request may move to from each status
const NEXT_STATUSES: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['BORROWED', 'REJECTED'],
  BORROWED: ['RETURNED'],
  RETURNED: [],
  REJECTED: [],
};
// Requests that still tie up the book for this user
const OPEN_STATUSES: BorrowStatus[] = ['PENDING', 'APPROVED', 'BORROWED'];

const include = {
  book: { select: { id: true, title: true, author: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BorrowRequestInclude;

// Serializable: two overlapping transactions cannot both pass the checks.
// The hosted database is far away, so allow more than Prisma's default 5 s.
const SERIALIZABLE = {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  maxWait: 10_000,
  timeout: 15_000,
};

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // One PENDING request per book on the user's reading list, all or nothing
  async create(userId: number, dto: CreateBorrowRequestDto) {
    return this.runSafely(() =>
      this.prisma.$transaction(async (tx) => {
        const books = await tx.book.findMany({
          where: { id: { in: dto.bookIds } },
          select: { id: true },
        });
        const missing = dto.bookIds.filter((id) => !books.some((b) => b.id === id));
        if (missing.length > 0) {
          throw new BadRequestException(`No book with id ${missing.join(', ')}`);
        }

        const open = await tx.borrowRequest.findMany({
          where: { userId, bookId: { in: dto.bookIds }, status: { in: OPEN_STATUSES } },
          include: { book: { select: { title: true } } },
        });
        if (open.length > 0) {
          const titles = open.map((r) => r.book.title).join(', ');
          throw new ConflictException(`You already have an open request for: ${titles}`);
        }

        // createMany inserts every request in one query but does not return
        // them, so fetch them back. The check above guarantees these are the
        // only open requests this user has for these books.
        await tx.borrowRequest.createMany({
          data: dto.bookIds.map((bookId) => ({ userId, bookId })),
        });
        return tx.borrowRequest.findMany({
          where: { userId, bookId: { in: dto.bookIds }, status: 'PENDING' },
          include,
          orderBy: { id: 'asc' },
        });
      }, SERIALIZABLE),
    );
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include,
      orderBy: { requestedAt: 'desc' },
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include,
      orderBy: { requestedAt: 'desc' },
    });
  }

  // Librarian moves a request on; returning a book late sets fineAmount
  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    return this.runSafely(() =>
      this.prisma.$transaction(async (tx) => {
        const request = await tx.borrowRequest.findUnique({
          where: { id },
          include: { book: { select: { totalCopies: true } } },
        });
        if (!request) {
          throw new NotFoundException(`Borrow request ${id} not found`);
        }
        if (!NEXT_STATUSES[request.status].includes(dto.status)) {
          throw new BadRequestException(
            `A ${request.status} request cannot be changed to ${dto.status}`,
          );
        }
        if (dto.borrowedAt && dto.status !== 'BORROWED') {
          throw new BadRequestException('borrowedAt can only be sent with status BORROWED');
        }
        if (dto.returnedAt && dto.status !== 'RETURNED') {
          throw new BadRequestException('returnedAt can only be sent with status RETURNED');
        }

        const now = new Date();
        const data: Prisma.BorrowRequestUpdateInput = { status: dto.status };

        if (dto.status === 'BORROWED') {
          const onLoan = await tx.borrowRequest.count({
            where: { bookId: request.bookId, status: 'BORROWED' },
          });
          if (onLoan >= request.book.totalCopies) {
            throw new ConflictException('Every copy of this book is already on loan');
          }
          const borrowedAt = this.pastOrNow(dto.borrowedAt, now, 'borrowedAt');
          data.borrowedAt = borrowedAt;
          data.dueDate = new Date(borrowedAt.getTime() + LOAN_DAYS * MS_PER_DAY);
        }

        if (dto.status === 'RETURNED') {
          const returnedAt = this.pastOrNow(dto.returnedAt, now, 'returnedAt');
          if (request.borrowedAt && returnedAt < request.borrowedAt) {
            throw new BadRequestException('returnedAt cannot be before borrowedAt');
          }
          data.returnedAt = returnedAt;
          data.fineAmount = calculateFine(request.dueDate!, returnedAt, FINE_PER_DAY);
        }

        return tx.borrowRequest.update({ where: { id }, data, include });
      }, SERIALIZABLE),
    );
  }

  private pastOrNow(value: string | undefined, now: Date, field: string): Date {
    if (!value) return now;
    const date = new Date(value);
    if (date > now) {
      throw new BadRequestException(`${field} cannot be in the future`);
    }
    return date;
  }

  // A clash with another transaction at the same moment becomes a 409
  private async runSafely<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (isPrismaError(error, TRANSACTION_CONFLICT)) {
        throw new ConflictException('Another update happened at the same time. Please try again.');
      }
      throw error;
    }
  }
}
