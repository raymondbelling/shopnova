// ─── ENUMS (mirror schema/shopnova.prisma exactly) ─────────────────────────
export type Role = 'SUPER_ADMIN' | 'VENDOR' | 'CUSTOMER' | 'DELIVERY';
export type OrderStatus = 'PENDING'|'CONFIRMED'|'PROCESSING'|'SHIPPED'|'DELIVERED'|'CANCELLED'|'REFUNDED';
export type PaymentStatus = 'UNPAID'|'PAID'|'PARTIALLY_REFUNDED'|'REFUNDED'|'FAILED';
export type PaymentMethod = 'STRIPE' | 'PAYFAST';
export type DeliveryStatus = 'ASSIGNED'|'PICKED_UP'|'IN_TRANSIT'|'DELIVERED'|'FAILED';
export type PayoutStatus = 'PENDING'|'PROCESSING'|'PAID'|'FAILED';
export type NotificationType =
  | 'ORDER_PLACED' | 'ORDER_CONFIRMED' | 'ORDER_SHIPPED' | 'ORDER_DELIVERED'
  | 'ORDER_CANCELLED' | 'OTP_SENT' | 'PAYOUT_PROCESSED' | 'VENDOR_APPROVED'
  | 'VENDOR_SUSPENDED' | 'REVIEW_POSTED' | 'LOW_STOCK' | 'NEW_DELIVERY';

// ─── API RESPONSE WRAPPER ───────────────────────────────────────────────────
export interface ApiResponse<T = undefined> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  details?: Record<string, string>;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

// ─── AUTH ───────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl: string | null;
  isVerified: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

// ─── FASTIFY REQUEST AUGMENTATION ──────────────────────────────────────────
export interface RequestUser extends AuthUser {
  vendorId?: string;
  customerId?: string;
  deliveryAgentId?: string;
}
