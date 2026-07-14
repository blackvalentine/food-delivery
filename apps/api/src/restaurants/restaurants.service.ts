import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema';
import { and, eq, ilike, or } from 'drizzle-orm';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject('DB') private readonly db: NeonHttpDatabase<typeof schema>,
  ) {}

  async findMyRestaurant(ownerId: string) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.ownerId, ownerId))
      .limit(1);

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    return restaurant;
  }

  async findById(id: string) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.id, id))
      .limit(1);

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    return restaurant;
  }

  async findAll(search?: string) {
    if (search) {
      return await this.db
        .select()
        .from(schema.restaurants)
        .where(
          and(
            eq(schema.restaurants.isOpen, true),
            or(
              ilike(schema.restaurants.name, `%${search}%`),
              ilike(schema.restaurants.cuisineType, `%${search}%`),
            ),
          ),
        );
    }
    return await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.isOpen, true));
  }

  async createRestaurant(
    ownerId: string,
    createRestaurantDto: CreateRestaurantDto,
  ) {
    const { name, description, address, cuisineType, imageUrl } =
      createRestaurantDto;

    const [existingRestaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.ownerId, ownerId));

    if (existingRestaurant) {
      throw new ForbiddenException('You already have a restaurant');
    }

    const [restaurant] = await this.db
      .insert(schema.restaurants)
      .values({
        ownerId,
        name,
        description,
        address,
        cuisineType,
        imageUrl,
      })
      .returning();

    return restaurant;
  }

  async updateRestaurant(
    id: string,
    ownerId: string,
    updateRestaurantDto: UpdateRestaurantDto,
  ) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.id, id))
      .limit(1);

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== ownerId) {
      throw new ForbiddenException('You are not the owner of this restaurant');
    }

    const [updatedRestaurant] = await this.db
      .update(schema.restaurants)
      .set({ ...updateRestaurantDto, updatedAt: new Date() })
      .where(eq(schema.restaurants.id, id))
      .returning();

    return updatedRestaurant;
  }
}
