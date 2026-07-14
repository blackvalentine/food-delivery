import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload, UserRole } from '@food-delivery/types';
import { MenuService } from './menu.service';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles } from 'src/auth/decorators/role.decorator';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { RolesGuard } from 'src/auth/guards/roles.guard';

type AuthRequest = ExpressRequest & { user: JwtPayload };

@Controller('menu')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('categories/:restaurantId')
  async getCategories(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
  ) {
    return await this.menuService.getCategories(restaurantId);
  }

  @Post('categories')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async createCategory(
    @Body() createCategoryDto: CreateCategoryDto,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.createCategory(
      req.user.sub,
      createCategoryDto,
    );
  }

  @Patch('categories/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.updateCategory(
      id,
      req.user.sub,
      updateCategoryDto,
    );
  }

  @Delete('categories/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async deleteCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.deleteCategory(id, req.user.sub);
  }

  @Get('items/:restaurantId')
  async getItemsByRestaurant(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
  ) {
    return await this.menuService.getItemsByRestaurant(restaurantId);
  }

  @Post('items')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async createMenuItem(
    @Body()
    createMenuItemDto: CreateMenuItemDto,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.createMenuItem(
      req.user.sub,
      createMenuItemDto,
    );
  }

  @Patch('items/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async updateMenuItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateMenuItemDto: UpdateMenuItemDto,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.updateMenuItem(
      id,
      req.user.sub,
      updateMenuItemDto,
    );
  }

  @Delete('items/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.RESTAURANT_OWNER)
  async deleteMenuItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
  ) {
    return await this.menuService.deleteMenuItem(id, req.user.sub);
  }
}
