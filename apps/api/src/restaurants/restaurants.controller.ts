import { JwtPayload, UserRole } from '@food-delivery/types';
import { RestaurantsService } from './restaurants.service';
import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
  Request,
  UseGuards,
  Patch,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles } from 'src/auth/decorators/role.decorator';
import { Request as ExpressRequest } from 'express';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { RolesGuard } from 'src/auth/guards/roles.guard';

type AuthRequest = ExpressRequest & { user: JwtPayload };

@Controller('restaurants')
@UseGuards(JwtAuthGuard)
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  async findAll(@Query('search') search?: string) {
    return await this.restaurantsService.findAll(search);
  }

  @Get('mine')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async findMyRestaurant(@Request() req: AuthRequest) {
    return await this.restaurantsService.findMyRestaurant(req.user.sub);
  }

  @Get(':id')
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return await this.restaurantsService.findById(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async createRestaurant(
    @Request() req: AuthRequest,
    @Body() createRestaurantDto: CreateRestaurantDto,
  ) {
    return await this.restaurantsService.createRestaurant(
      req.user.sub,
      createRestaurantDto,
    );
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async updateRestaurant(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthRequest,
    @Body() updateRestaurantDto: UpdateRestaurantDto,
  ) {
    return await this.restaurantsService.updateRestaurant(
      id,
      req.user.sub,
      updateRestaurantDto,
    );
  }
}
