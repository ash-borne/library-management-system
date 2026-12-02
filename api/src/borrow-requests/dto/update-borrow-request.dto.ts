import { IsEnum, IsISO8601, IsOptional } from 'class-validator';
import { BorrowStatus } from '../../generated/prisma/client';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  // Optional, with status BORROWED: when the book was picked up (default: now)
  @IsOptional()
  @IsISO8601()
  borrowedAt?: string;

  // Optional, with status RETURNED: when the book came back (default: now)
  @IsOptional()
  @IsISO8601()
  returnedAt?: string;
}
