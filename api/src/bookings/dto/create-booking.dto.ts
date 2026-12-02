import { IsInt, IsISO8601, IsPositive } from 'class-validator';

// Example: { "spaceId": 1, "startTime": "2026-12-20T11:00:00.000Z",
//            "endTime": "2026-12-20T13:00:00.000Z" }
export class CreateBookingDto {
  @IsInt()
  @IsPositive()
  spaceId: number;

  // Full date and time (ISO 8601), so the time zone is never ambiguous
  @IsISO8601({ strict: true })
  startTime: string;

  @IsISO8601({ strict: true })
  endTime: string;
}
