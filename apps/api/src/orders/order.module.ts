import { Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { GatewayModule } from 'src/gateway/gateway.module';
import { DriverModule } from 'src/driver/driver.module';

@Module({
  imports: [AuthModule, GatewayModule, DriverModule],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule {}
