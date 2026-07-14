import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtPayload, UserRole } from '@food-delivery/types';
import { ReviewsService } from './reviews.service';
import { Roles } from 'src/auth/decorators/role.decorator';

type AuthRequest = ExpressRequest & { user: JwtPayload };

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  async createReview(
    @Body() dto: CreateReviewDto,
    @Request() req: AuthRequest,
  ) {
    return await this.reviewsService.createReview(dto, req.user.sub);
  }

  @Get('restaurant/:restaurantId')
  async getRestaurantReviews(@Param('restaurantId') restaurantId: string) {
    return await this.reviewsService.getRestaurantReviews(restaurantId);
  }

  @Get('restaurant/:restaurantId/average')
  async getRestaurantAverage(@Param('restaurantId') restaurantId: string) {
    return await this.reviewsService.getRestaurantAverageRating(restaurantId);
  }

  @Get('driver/:driverId/average')
  async getDriverAverage(@Param('driverId') driverId: string) {
    return await this.reviewsService.getDriverAverageRating(driverId);
  }

  @Get('order/:orderId/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  async hasReviewed(
    @Param('orderId') orderId: string,
    @Request() req: AuthRequest,
  ) {
    return await this.reviewsService.hasReviewedOrder(orderId, req.user.sub);
  }
}
