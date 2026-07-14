import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuService {
  constructor(
    @Inject('DB') private readonly db: NeonHttpDatabase<typeof schema>,
  ) {}

  private async getRestaurantByOwner(ownerId: string) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.ownerId, ownerId));

    if (!restaurant) {
      throw new NotFoundException('You do not have a restaurant yet.');
    }

    return restaurant;
  }

  async createCategory(ownerId: string, createCategoryDto: CreateCategoryDto) {
    const restaurant = await this.getRestaurantByOwner(ownerId);

    const [category] = await this.db
      .insert(schema.menuCategories)
      .values({
        restaurantId: restaurant.id,
        name: createCategoryDto.name,
      })
      .returning();
    return category;
  }

  async getCategories(restaurantId: string) {
    return await this.db
      .select()
      .from(schema.menuCategories)
      .where(eq(schema.menuCategories.restaurantId, restaurantId));
  }

  async updateCategory(
    id: string,
    ownerId: string,
    updateCategoryDto: UpdateCategoryDto,
  ) {
    const restaurant = await this.getRestaurantByOwner(ownerId);

    const [category] = await this.db
      .select()
      .from(schema.menuCategories)
      .where(eq(schema.menuCategories.id, id));

    if (!category) {
      throw new NotFoundException(
        'This category does not belong to this restaurant.',
      );
    }

    if (category.restaurantId !== restaurant.id) {
      throw new ForbiddenException(
        'This category does not belong to this restaurant.',
      );
    }

    const [updatedCategory] = await this.db
      .update(schema.menuCategories)
      .set({
        name: updateCategoryDto.name,
      })
      .where(eq(schema.menuCategories.id, id))
      .returning();
    return updatedCategory;
  }

  async deleteCategory(id: string, ownerId: string) {
    const restaurant = await this.getRestaurantByOwner(ownerId);
    const [category] = await this.db
      .select()
      .from(schema.menuCategories)
      .where(eq(schema.menuCategories.id, id));

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.restaurantId !== restaurant.id) {
      throw new ForbiddenException(
        'This category does not belong to this restaurant.',
      );
    }

    await this.db
      .delete(schema.menuCategories)
      .where(eq(schema.menuCategories.id, id));
    return { message: 'Category deleted successfully' };
  }

  async createMenuItem(ownerId: string, createMenuItemDto: CreateMenuItemDto) {
    const restaurant = await this.getRestaurantByOwner(ownerId);

    const [menuItem] = await this.db
      .insert(schema.menuItems)
      .values({
        restaurantId: restaurant.id,
        categoryId: createMenuItemDto.categoryId,
        name: createMenuItemDto.name,
        description: createMenuItemDto.description,
        price: createMenuItemDto.price,
        imageUrl: createMenuItemDto.imageUrl,
      })
      .returning();
    return menuItem;
  }

  async getItemsByRestaurant(restaurantId: string) {
    // return all items for a restaurant - FE groups them by category
    return await this.db
      .select()
      .from(schema.menuItems)
      .where(eq(schema.menuItems.restaurantId, restaurantId));
  }

  async updateMenuItem(
    id: string,
    ownerId: string,
    updateMenuItemDto: UpdateMenuItemDto,
  ) {
    const restaurant = await this.getRestaurantByOwner(ownerId);

    const [menuItem] = await this.db
      .select()
      .from(schema.menuItems)
      .where(eq(schema.menuItems.id, id));

    if (!menuItem) {
      throw new NotFoundException('MenuItem not found');
    }

    if (menuItem.restaurantId !== restaurant.id) {
      throw new ForbiddenException(
        'This menu item does not belong to this restaurant.',
      );
    }

    const [updatedMenuItem] = await this.db
      .update(schema.menuItems)
      .set({
        ...updateMenuItemDto,
        updatedAt: new Date(),
      })
      .where(eq(schema.menuItems.id, id))
      .returning();
    return updatedMenuItem;
  }

  async deleteMenuItem(id: string, ownerId: string) {
    const restaurant = await this.getRestaurantByOwner(ownerId);
    const [menuItem] = await this.db
      .select()
      .from(schema.menuItems)
      .where(eq(schema.menuItems.id, id));

    if (!menuItem) {
      throw new NotFoundException('MenuItem not found');
    }

    if (menuItem.restaurantId !== restaurant.id) {
      throw new ForbiddenException(
        'This menu item does not belong to this restaurant.',
      );
    }

    await this.db.delete(schema.menuItems).where(eq(schema.menuItems.id, id));
    return { message: 'MenuItem deleted successfully' };
  }
}
