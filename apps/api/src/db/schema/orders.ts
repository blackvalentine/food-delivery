import {
  pgTable,
  pgEnum,
  uuid,
  timestamp,
  numeric,
  text,
  integer,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { restaurants } from './restaurants';
import { menuItems } from './menus';

export const orderStatusEnum = pgEnum('order_status', [
  'PENDING', // placed, wating for payment
  'CONFIRMED', // payment confirmed by stripe webhook
  'PREPARING', // kitchen is preparing the order
  'READY', // ready to be delivered
  'PICKED_UP', // picked up by the driver
  'DELIVERED', // delivered to the customer
  'CANCELLED', // cancelled by the customer or restaurant
]);

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  customerId: uuid('customer_id')
    .notNull()
    .references(() => users.id, {
      onDelete: 'cascade',
    }),
  restaurantId: uuid('restaurant_id')
    .notNull()
    .references(() => restaurants.id, {
      onDelete: 'cascade',
    }),
  driverId: uuid('driver_id').references(() => users.id, {
    onDelete: 'cascade',
  }),
  status: orderStatusEnum('status').notNull().default('PENDING'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 })
    .notNull()
    .default('0'),
  deliveryAddress: text('delivery_address').notNull(),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').references(() => orders.id, {
    onDelete: 'cascade',
  }),
  menuItemId: uuid('menu_item_id').references(() => menuItems.id, {
    onDelete: 'cascade',
  }),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
