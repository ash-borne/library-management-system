import { Controller, Get } from '@nestjs/common';
import { BookingsService } from './bookings.service';

// GET /spaces - public list of rooms for the booking form
@Controller('spaces')
export class SpacesController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findAll() {
    return this.bookingsService.findSpaces();
  }
}
