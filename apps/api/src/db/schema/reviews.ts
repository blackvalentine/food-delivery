import { pgTable, timestamp, uuid, text, integer } from 'drizzle-orm/pg-core';
import { users } from './users';
import { restaurants } from './restaurants';
import { orders } from './orders';

export const reviews = pgTable('reviews', {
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
  orderId: uuid('order_id')
    .notNull()
    .unique()
    .references(() => orders.id, {
      onDelete: 'cascade',
    }),
  driverId: uuid('driver_id').references(() => users.id, {
    onDelete: 'cascade',
  }),
  restaurantRating: integer('restaurant_rating').notNull(),
  driverRating: integer('driver_rating'),
  comment: text('comment'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
