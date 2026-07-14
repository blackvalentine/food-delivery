import { Controller, Get } from '@nestjs/common';
import type { HealthCheckResponse } from '@food-delivery/types';
import { Inject } from '@nestjs/common';
import * as schema from './db/schema';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';

@Controller()
export class AppController {
  constructor(
    @Inject('DB') private readonly db: NeonHttpDatabase<typeof schema>,
  ) {}

  @Get('db-test')
  async dbTest() {
    const result = await this.db.select().from(schema.users);
    return { users: result, count: result.length };
  }

  @Get('health')
  healthCheck(): HealthCheckResponse {
    return {
      status: 'ok',
      timestamp: new Date(),
    };
  }
}
