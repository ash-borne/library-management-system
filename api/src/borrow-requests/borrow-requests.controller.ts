import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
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
import { BorrowStatus, Role } from '../generated/prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

// Every route needs a logged-in user; @Roles narrows some to librarians
@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  // POST /borrow-requests { bookIds: [...] } - request the reading list
  @Post()
  create(@Req() req: { user: AuthUser }, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequestsService.create(req.user.id, dto);
  }

  // GET /borrow-requests/mine - the logged-in user's own requests
  @Get('mine')
  findMine(@Req() req: { user: AuthUser }) {
    return this.borrowRequestsService.findMine(req.user.id);
  }

  // Admin: GET /borrow-requests?status=PENDING - every request
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query('status', new ParseEnumPipe(BorrowStatus, { optional: true }))
    status?: BorrowStatus,
  ) {
    return this.borrowRequestsService.findAll(status);
  }

  // Admin: PATCH /borrow-requests/:id { status } - fines are set on late returns
  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }
}
