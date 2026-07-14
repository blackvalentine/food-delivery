import {
  pgTable,
  timestamp,
  uuid,
  text,
  boolean,
  numeric,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const restaurants = pgTable('restaurants', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  address: text('address').notNull(),
  cuisineType: text('cuisine_type').notNull(),
  isOpen: boolean('is_open').notNull().default(false),
  rating: numeric('rating', { precision: 3, scale: 2 }).default('0'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type Restaurant = typeof restaurants.$inferSelect;
export type NewRestaurant = typeof restaurants.$inferInsert;
