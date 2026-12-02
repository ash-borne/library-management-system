import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../generated/prisma/client';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

// Every route needs a logged-in user; @Roles narrows some to librarians
@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // POST /bookings - 409 Conflict if the space is taken for that time
  @Post()
  create(@Req() req: { user: AuthUser }, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.id, dto);
  }

  // GET /bookings/mine - the logged-in user's own bookings
  @Get('mine')
  findMine(@Req() req: { user: AuthUser }) {
    return this.bookingsService.findMine(req.user.id);
  }

  // Admin: GET /bookings?spaceId=1 - every booking
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query('spaceId', new ParseIntPipe({ optional: true })) spaceId?: number,
  ) {
    return this.bookingsService.findAll(spaceId);
  }

  // PATCH /bookings/:id/cancel - by the person who booked, or a librarian
  @Patch(':id/cancel')
  cancel(@Req() req: { user: AuthUser }, @Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id, req.user);
  }
}
