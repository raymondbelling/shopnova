import type { PrismaClient } from '@shopnova/db';
import { VendorModel } from '../models/vendor.model.js';
import { UserModel } from '../models/user.model.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../lib/errors.js';
import { logAudit } from '../services/audit.service.js';
import { createNotification, notifyAllSuperAdmins } from '../services/notification.service.js';
import { emailService } from '../services/email.service.js';
import { uniqueSlug } from '../lib/slugify.js';
import type { FastifyRequest } from 'fastify';

export class VendorController {
  private vendorModel: VendorModel;
  private userModel: UserModel;

  constructor(private readonly db: PrismaClient) {
    this.vendorModel = new VendorModel(db);
    this.userModel = new UserModel(db);
  }

  async applyAsVendor(userId: string, data: { storeName: string; storeSlug?: string; description?: string }, request: FastifyRequest) {
    const existing = await this.vendorModel.findByUserId(userId);
    if (existing) throw new ConflictError('You already have a vendor application or store');

    const slug = await uniqueSlug(
      data.storeSlug ?? data.storeName,
      (s) => this.vendorModel.slugExists(s),
    );

    const vendor = await this.vendorModel.create({ userId, storeName: data.storeName, storeSlug: slug, description: data.description });

    await notifyAllSuperAdmins(this.db, {
      type: 'VENDOR_APPROVED',
      title: 'New Vendor Application',
      body: `${data.storeName} has applied to become a vendor`,
      data: { vendorId: vendor.id },
    });

    await logAudit(this.db, { userId, action: 'VENDOR_APPLIED', resource: 'Vendor', resourceId: vendor.id, request });
    return vendor;
  }

  async approveVendor(vendorId: string, approvingAdminId: string, request: FastifyRequest) {
    const vendor = await this.vendorModel.findById(vendorId);
    if (!vendor) throw new NotFoundError('Vendor');
    if (vendor.isApproved) throw new ConflictError('Vendor is already approved');

    await this.vendorModel.approve(vendorId, approvingAdminId);
    await this.userModel.update(vendor.userId, { role: 'VENDOR' });
    await this.db.customer.upsert({ where: { userId: vendor.userId }, create: { userId: vendor.userId }, update: {} });

    await emailService.sendVendorApproval(vendor.user.email, vendor.storeName);
    await createNotification(this.db, { userId: vendor.userId, type: 'VENDOR_APPROVED', title: 'Store Approved!', body: `Your store "${vendor.storeName}" is now live on ShopNova`, data: { vendorId } });
    await logAudit(this.db, { userId: approvingAdminId, action: 'VENDOR_APPROVED', resource: 'Vendor', resourceId: vendorId, before: { isApproved: false }, after: { isApproved: true }, request });
  }

  async suspendVendor(vendorId: string, reason: string, adminId: string, request: FastifyRequest) {
    const vendor = await this.vendorModel.findById(vendorId);
    if (!vendor) throw new NotFoundError('Vendor');

    await this.vendorModel.suspend(vendorId, reason);
    await createNotification(this.db, { userId: vendor.userId, type: 'VENDOR_SUSPENDED', title: 'Store Suspended', body: `Your store has been suspended. Reason: ${reason}` });
    await logAudit(this.db, { userId: adminId, action: 'VENDOR_SUSPENDED', resource: 'Vendor', resourceId: vendorId, after: { reason }, request });
  }

  async getMyStore(userId: string) {
    const vendor = await this.vendorModel.findByUserId(userId);
    if (!vendor) throw new NotFoundError('Vendor store');
    if (!vendor.isApproved) throw new ForbiddenError('Your store is pending approval');
    const [productCount, pendingOrders] = await Promise.all([
      this.db.product.count({ where: { vendorId: vendor.id, deletedAt: null } }),
      this.db.order.count({ where: { vendorId: vendor.id, status: 'PENDING' } }),
    ]);
    return { ...vendor, productCount, pendingOrders };
  }

  async updateMyStore(userId: string, data: { storeName?: string; description?: string; logoUrl?: string; bannerUrl?: string }) {
    const vendor = await this.vendorModel.findByUserId(userId);
    if (!vendor) throw new NotFoundError('Vendor store');
    return this.vendorModel.update(vendor.id, data);
  }

  async listVendors(opts: { page?: number; limit?: number; isApproved?: boolean; search?: string }) {
    return this.vendorModel.findMany(opts);
  }

  async getVendorBySlug(slug: string) {
    const vendor = await this.vendorModel.findBySlug(slug);
    if (!vendor) throw new NotFoundError('Vendor');
    return vendor;
  }
}
