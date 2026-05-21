import type { PrismaClient } from '@shopnova/db';
import { ReviewModel } from '../models/review.model.js';
import { ProductModel } from '../models/product.model.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../lib/errors.js';
import type { FastifyRequest } from 'fastify';

export class ReviewController {
  private reviewModel: ReviewModel;
  private productModel: ProductModel;

  constructor(private readonly db: PrismaClient) {
    this.reviewModel = new ReviewModel(db);
    this.productModel = new ProductModel(db);
  }

  async listByProduct(productId: string, opts: { page?: number; limit?: number; rating?: number }) {
    const product = await this.productModel.findById(productId);
    if (!product) throw new NotFoundError('Product');
    return this.reviewModel.findByProduct(productId, opts);
  }

  async listBySlug(slug: string, opts: { page?: number; limit?: number; rating?: number }) {
    const product = await this.productModel.findBySlug(slug);
    if (!product) throw new NotFoundError('Product');
    return this.reviewModel.findByProduct(product.id, opts);
  }

  async myReviews(customerId: string, opts: { page?: number; limit?: number }) {
    return this.reviewModel.findByCustomer(customerId, opts);
  }

  async create(customerId: string, input: {
    productId: string;
    orderId: string;
    rating: number;
    title?: string;
    body?: string;
    images?: string[];
  }, request: FastifyRequest) {
    const product = await this.productModel.findById(input.productId);
    if (!product) throw new NotFoundError('Product');

    const delivered = await this.db.orderItem.findFirst({
      where: {
        productId: input.productId,
        order: { id: input.orderId, customerId, status: 'DELIVERED' },
      },
    });
    if (!delivered) throw new ConflictError('You can only review products from delivered orders');

    const existing = await this.db.review.findUnique({
      where: { customerId_productId: { customerId, productId: input.productId } },
    });
    if (existing) throw new ConflictError('You have already reviewed this product');

    const review = await this.reviewModel.create({
      rating: input.rating,
      title: input.title,
      body: input.body,
      images: input.images ?? [],
      isVerified: true,
      product: { connect: { id: input.productId } },
      customer: { connect: { id: customerId } },
      order: { connect: { id: input.orderId } },
    });

    await this.productModel.updateAverageRating(input.productId);
    return review;
  }

  async update(reviewId: string, customerId: string, input: { rating?: number; title?: string; body?: string; images?: string[] }) {
    const review = await this.db.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundError('Review');
    if (review.customerId !== customerId) throw new ForbiddenError('Not your review');

    const updated = await this.reviewModel.update(reviewId, input);
    await this.productModel.updateAverageRating(review.productId);
    return updated;
  }

  async vendorReply(reviewId: string, vendorId: string, reply: string) {
    const review = await this.db.review.findUnique({
      where: { id: reviewId },
      include: { product: { select: { vendorId: true } } },
    });
    if (!review) throw new NotFoundError('Review');
    if (review.product.vendorId !== vendorId) throw new ForbiddenError('Not your product');
    return this.reviewModel.updateVendorReply(reviewId, reply);
  }

  async delete(reviewId: string, actorId: string, isAdmin: boolean) {
    const review = await this.db.review.findUnique({
      where: { id: reviewId },
      include: { customer: { select: { userId: true } } },
    });
    if (!review) throw new NotFoundError('Review');
    if (!isAdmin && review.customer.userId !== actorId) throw new ForbiddenError('Not your review');
    await this.reviewModel.delete(reviewId);
    await this.productModel.updateAverageRating(review.productId);
  }

  async markHelpful(reviewId: string) {
    const review = await this.db.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundError('Review');
    return this.db.review.update({ where: { id: reviewId }, data: { helpfulCount: { increment: 1 } } });
  }
}
