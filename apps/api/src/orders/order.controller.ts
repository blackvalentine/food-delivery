import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { Request as ExpressRequest } from 'express';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtPayload, UserRole } from '@food-delivery/types';
import { Roles } from '../auth/decorators/role.decorator';
import { UpdateStatusDto } from './dto/update-status.dto';

type AuthRequest = ExpressRequest & { user: JwtPayload };

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  async createOrder(
    @Req() req: AuthRequest,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return await this.orderService.createOrder(req.user.sub, createOrderDto);
  }

  @Get('mine')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER, UserRole.DRIVER)
  async findMyOrders(@Req() req: AuthRequest) {
    return await this.orderService.findMyOrders(req.user);
  }

  @Get('restaurant')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async findByRestaurant(@Req() req: AuthRequest) {
    return await this.orderService.findByRestaurant(req.user.sub);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.DRIVER)
  async updateStatus(
    @Param('id') id: string,
    @Req() req: AuthRequest,
    @Body() dto: UpdateStatusDto,
  ) {
    return await this.orderService.updateStatus(id, dto.status, req.user);
  }

  @Get(':id')
  async findOrderById(@Req() req: AuthRequest, @Param('id') id: string) {
    return await this.orderService.findOrderById(id, req.user);
  }
}
