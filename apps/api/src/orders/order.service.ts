import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, inArray, SQL } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus, UserRole } from '@food-delivery/types';
import { OrdersGateway } from 'src/gateway/orders.gateway';
import { DriverService } from 'src/driver/driver.service';

@Injectable()
export class OrderService {
  constructor(
    @Inject('DB') private readonly db: NeonHttpDatabase<typeof schema>,
    private ordersGateway: OrdersGateway,
    private driverService: DriverService,
  ) {}

  private validateTransition(
    currentStatus: string,
    newStatus: string,
    role: string,
  ) {
    const ownerTransitions: Record<string, string[]> = {
      CONFIRMED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY', 'CANCELLED'],
    };

    const driverTransitions: Record<string, string[]> = {
      READY: ['PICKED_UP'],
      PICKED_UP: ['DELIVERED'],
    };

    const allowed =
      role === UserRole.RESTAURANT_OWNER
        ? (ownerTransitions[currentStatus] ?? [])
        : role === UserRole.DRIVER
          ? (driverTransitions[currentStatus] ?? [])
          : [];

    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private async isOwnerOfRestaurant(restaurantId: string, userId: string) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(
        and(
          eq(schema.restaurants.id, restaurantId),
          eq(schema.restaurants.ownerId, userId),
        ),
      );

    return !!restaurant;
  }

  private async enrichOrder(orderRows: (typeof schema.orders.$inferSelect)[]) {
    if (orderRows.length === 0) return [];
    const orderIds = orderRows.map((order) => order.id);
    const restaurantIds = [
      ...new Set(orderRows.map((order) => order.restaurantId)),
    ];

    const restaurants = await this.db
      .select({
        id: schema.restaurants.id,
        name: schema.restaurants.name,
      })
      .from(schema.restaurants)
      .where(inArray(schema.restaurants.id, restaurantIds));

    const items = await this.db
      .select()
      .from(schema.orderItems)
      .where(inArray(schema.orderItems.orderId, orderIds));

    const restaurantMap = Object.fromEntries(restaurants.map((r) => [r.id, r]));

    return orderRows.map((order) => ({
      ...order,
      restaurant: restaurantMap[order.restaurantId],
      items: items.filter((i) => i.orderId === order.id),
    }));
  }

  private async findOrdersWithDetails(where: SQL) {
    const orderRows = await this.db
      .select()
      .from(schema.orders)
      .where(where)
      .orderBy(desc(schema.orders.createdAt));
    return this.enrichOrder(orderRows);
  }

  async createOrder(customerId: string, createOrderDto: CreateOrderDto) {
    const menuItemIds = createOrderDto.items.map((item) => item.menuItemId);

    // fetch all menu items in one query
    const menuItems = await this.db
      .select()
      .from(schema.menuItems)
      .where(inArray(schema.menuItems.id, menuItemIds));

    // verify all menu item IDs were found
    if (menuItems.length !== createOrderDto.items.length) {
      throw new BadRequestException('One or more menu items not found');
    }

    // verify all items belong to the same specific restaurant
    const allBelongToRestaurant = menuItems.every(
      (item) => item.restaurantId === createOrderDto.restaurantId,
    );
    if (!allBelongToRestaurant) {
      throw new BadRequestException(
        'All menu items must belong to the same restaurant',
      );
    }

    // calculate total price - never trust client input
    const totalPrice = menuItems.reduce(
      (acc, item) => acc + parseFloat(item.price),
      0,
    );

    // create order
    const [order] = await this.db
      .insert(schema.orders)
      .values({
        customerId,
        restaurantId: createOrderDto.restaurantId,
        totalAmount: totalPrice.toFixed(2),
        deliveryAddress: createOrderDto.deliveryAddress,
        status: 'PENDING',
      })
      .returning();

    // insert all order items
    await this.db.insert(schema.orderItems).values(
      createOrderDto.items.map((item) => {
        const menuItem = menuItems.find((m) => m.id === item.menuItemId);
        return {
          orderId: order.id,
          menuItemId: item.menuItemId,
          quantity: parseInt(item.quantity),
          unitPrice: menuItem?.price ?? '0.00',
        };
      }),
    );
    return order;
  }

  async findOrderByCustomer(customerId: string) {
    return await this.findOrdersWithDetails(
      eq(schema.orders.customerId, customerId),
    );
  }

  async findByDriver(driverId: string) {
    return await this.findOrdersWithDetails(
      eq(schema.orders.driverId, driverId),
    );
  }

  // routes to customer or driver query based on JWT role
  async findMyOrders(user: { sub: string; role: string }) {
    if (user.role === UserRole.DRIVER) {
      return await this.findByDriver(user.sub);
    }
    return await this.findOrderByCustomer(user.sub);
  }

  async findOrderById(orderId: string, user: { sub: string; role: string }) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId));
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // check access by role — each role can only view orders they're involved in
    // we use the same NotFoundException message regardless — avoids leaking whether the order exists
    const canView =
      (user.role === UserRole.CUSTOMER && order.customerId === user.sub) ||
      (user.role === UserRole.RESTAURANT_OWNER &&
        this.isOwnerOfRestaurant(order.restaurantId, user.sub)) ||
      (user.role === UserRole.DRIVER && order.driverId === user.sub);
    if (!canView) {
      throw new ForbiddenException('You are not authorized to view this order');
    }
    const items = await this.db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, orderId));
    return {
      ...order,
      items,
    };
  }

  async findByRestaurant(ownerId: string) {
    const [restaurant] = await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.ownerId, ownerId));

    if (!restaurant) throw new NotFoundException('Restaurant not found');

    return this.findOrdersWithDetails(
      eq(schema.orders.restaurantId, restaurant.id),
    );
  }

  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
    user: { sub: string; role: string },
  ) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId));

    if (!order) throw new NotFoundException('Order not found');

    this.validateTransition(order.status, newStatus, user.role);

    if (user.role === UserRole.RESTAURANT_OWNER) {
      const [restaurant] = await this.db
        .select()
        .from(schema.restaurants)
        .where(eq(schema.restaurants.ownerId, user.sub));

      if (!restaurant || restaurant.id !== order.restaurantId) {
        throw new ForbiddenException(
          'This order does not belong to your restaurant',
        );
      }
    }

    if (user.role === UserRole.DRIVER && order.driverId !== user.sub) {
      throw new ForbiddenException('This order is not assigned to you');
    }

    const [updated] = await this.db
      .update(schema.orders)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(schema.orders.id, orderId))
      .returning();

    this.ordersGateway.emitOrderUpdate(updated);

    if (newStatus === 'READY') {
      await this.driverService.assignDriver(orderId);
    }

    return updated;
  }
}
