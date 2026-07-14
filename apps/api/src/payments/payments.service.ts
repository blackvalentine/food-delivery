import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema';
import { OrdersGateway } from '../gateway/orders.gateway';

@Injectable()
export class PaymentsService {
  private readonly stripe: InstanceType<typeof Stripe>;

  constructor(
    @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
    private ordersGateway: OrdersGateway,
  ) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  }

  async createPaymentIntent(orderId: string, customerId: string) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId));

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.customerId !== customerId) {
      throw new BadRequestException('Order does not belong to customer');
    }

    if (order.status !== 'PENDING') {
      throw new BadRequestException('Order is no longer pending');
    }

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: Math.round(parseFloat(order.totalAmount) * 100),
      currency: 'usd',
      metadata: {
        orderId: order.id,
      },
    });

    await this.db
      .update(schema.orders)
      .set({ stripePaymentIntentId: paymentIntent.id })
      .where(eq(schema.orders.id, order.id));

    return {
      clientSecret: paymentIntent.client_secret,
    };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    let event: ReturnType<typeof this.stripe.webhooks.constructEvent>;

    try {
      // verify webhook signature — ensures the request is genuinely from Stripe
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!,
      );
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }

    if (event.type === 'payment_intent.succeeded') {
      type StripePaymentIntent = Awaited<
        ReturnType<typeof this.stripe.paymentIntents.create>
      >;
      const paymentIntent = event.data.object as StripePaymentIntent;

      const [order] = await this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.stripePaymentIntentId, paymentIntent.id));

      if (!order) return { received: true }; // order not found — ignore

      // idempotency check — skip if already confirmed (Stripe can resend webhooks)
      if (order.status === 'CONFIRMED') return { received: true };

      const [updated] = await this.db
        .update(schema.orders)
        .set({ status: 'CONFIRMED', updatedAt: new Date() })
        .where(eq(schema.orders.id, order.id))
        .returning();
      console.log('updated', updated);

      this.ordersGateway.emitOrderUpdate(updated);
    }

    return { received: true }; // always return 200 to Stripe
  }
}
