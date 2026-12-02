import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { SpacesController } from './spaces.controller';

// PrismaService comes from the global PrismaModule
@Module({
  controllers: [BookingsController, SpacesController],
  providers: [BookingsService],
})
export class BookingsModule {}
