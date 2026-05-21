import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  console.log('🌱 Seeding ShopNova database...');

  // ─── SUPER ADMIN ─────────────────────────────────────────────────────────
  const admin = await db.user.upsert({
    where: { email: 'admin@shopnova.co.za' },
    update: {},
    create: { email: 'admin@shopnova.co.za', name: 'Patricia Nkosi', role: 'SUPER_ADMIN', isVerified: true },
  });

  // ─── VENDORS ──────────────────────────────────────────────────────────────
  const vendorUsers = await Promise.all([
    db.user.upsert({ where: { email: 'cape.boutique@shopnova.co.za' }, update: {}, create: { email: 'cape.boutique@shopnova.co.za', name: 'Amara Dlamini', role: 'VENDOR', isVerified: true } }),
    db.user.upsert({ where: { email: 'tech.gadgets@shopnova.co.za' }, update: {}, create: { email: 'tech.gadgets@shopnova.co.za', name: 'Sipho Ndlovu', role: 'VENDOR', isVerified: true } }),
    db.user.upsert({ where: { email: 'fresh.organics@shopnova.co.za' }, update: {}, create: { email: 'fresh.organics@shopnova.co.za', name: 'Lerato Molefe', role: 'VENDOR', isVerified: true } }),
  ]);

  const vendors = await Promise.all([
    db.vendor.upsert({
      where: { userId: vendorUsers[0]!.id },
      update: {},
      create: { userId: vendorUsers[0]!.id, storeName: 'Cape Town Boutique', storeSlug: 'cape-town-boutique', description: 'Curated fashion from the Mother City', isApproved: true, approvedAt: new Date(), approvedById: admin.id, commissionRate: 8, totalEarnings: 45000 },
    }),
    db.vendor.upsert({
      where: { userId: vendorUsers[1]!.id },
      update: {},
      create: { userId: vendorUsers[1]!.id, storeName: 'Tech Gadgets ZA', storeSlug: 'tech-gadgets-za', description: 'Latest tech at competitive prices', isApproved: true, approvedAt: new Date(), approvedById: admin.id, commissionRate: 10, totalEarnings: 120000 },
    }),
    db.vendor.upsert({
      where: { userId: vendorUsers[2]!.id },
      update: {},
      create: { userId: vendorUsers[2]!.id, storeName: 'Fresh Organics', storeSlug: 'fresh-organics', description: 'Organic produce delivered fresh daily', isApproved: true, approvedAt: new Date(), approvedById: admin.id, commissionRate: 12, totalEarnings: 28000 },
    }),
  ]);

  // ─── CUSTOMERS ────────────────────────────────────────────────────────────
  const customerUsers = await Promise.all([
    db.user.upsert({ where: { email: 'thabo@gmail.com' }, update: {}, create: { email: 'thabo@gmail.com', name: 'Thabo Khumalo', role: 'CUSTOMER', isVerified: true } }),
    db.user.upsert({ where: { email: 'zanele@gmail.com' }, update: {}, create: { email: 'zanele@gmail.com', name: 'Zanele Mokoena', role: 'CUSTOMER', isVerified: true } }),
    db.user.upsert({ where: { email: 'pieter@gmail.com' }, update: {}, create: { email: 'pieter@gmail.com', name: 'Pieter van der Berg', role: 'CUSTOMER', isVerified: true } }),
    db.user.upsert({ where: { email: 'nomsa@gmail.com' }, update: {}, create: { email: 'nomsa@gmail.com', name: 'Nomsa Sithole', role: 'CUSTOMER', isVerified: true } }),
    db.user.upsert({ where: { email: 'rashid@gmail.com' }, update: {}, create: { email: 'rashid@gmail.com', name: 'Rashid Isaacs', role: 'CUSTOMER', isVerified: true } }),
  ]);

  const customers = await Promise.all(customerUsers.map(u =>
    db.customer.upsert({ where: { userId: u.id }, update: {}, create: { userId: u.id, loyaltyPoints: Math.floor(Math.random() * 500) } }),
  ));

  // Addresses for customers
  const provinces = ['GP', 'WC', 'KZN', 'EC', 'LP'];
  const cities = ['Johannesburg', 'Cape Town', 'Durban', 'Port Elizabeth', 'Polokwane'];
  await Promise.all(customers.map((c, i) =>
    db.address.createMany({
      data: [
        { customerId: c.id, label: 'Home', street: `${(i+1)*10} Main Street`, suburb: 'Sandton', city: cities[i]!, province: provinces[i]!, postalCode: `${2000 + i * 100}`, isDefault: true },
        { customerId: c.id, label: 'Work', street: `${(i+1)*5} Business Ave`, suburb: 'CBD', city: cities[i]!, province: provinces[i]!, postalCode: `${2001 + i * 100}` },
      ],
      skipDuplicates: true,
    }),
  ));

  // ─── DELIVERY AGENTS ──────────────────────────────────────────────────────
  const deliveryUsers = await Promise.all([
    db.user.upsert({ where: { email: 'bongani@delivery.co.za' }, update: {}, create: { email: 'bongani@delivery.co.za', name: 'Bongani Zulu', role: 'DELIVERY', isVerified: true } }),
    db.user.upsert({ where: { email: 'etienne@delivery.co.za' }, update: {}, create: { email: 'etienne@delivery.co.za', name: 'Etienne du Plessis', role: 'DELIVERY', isVerified: true } }),
  ]);

  await Promise.all(deliveryUsers.map((u, i) =>
    db.deliveryAgent.upsert({
      where: { userId: u.id },
      update: {},
      create: { userId: u.id, isAvailable: true, vehicleType: i === 0 ? 'MOTORCYCLE' : 'CAR', vehicleReg: i === 0 ? 'GP 123-456' : 'WC 789-012', rating: 4.8 - i * 0.3, totalDeliveries: 150 + i * 50, totalEarnings: 9000 + i * 3000 },
    }),
  ));

  // ─── CATEGORIES ───────────────────────────────────────────────────────────
  const topCats = await Promise.all([
    db.category.upsert({ where: { slug: 'fashion' }, update: {}, create: { name: 'Fashion', slug: 'fashion', imageUrl: 'https://picsum.photos/seed/fashion/800/400', sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'electronics' }, update: {}, create: { name: 'Electronics', slug: 'electronics', imageUrl: 'https://picsum.photos/seed/electronics/800/400', sortOrder: 2 } }),
    db.category.upsert({ where: { slug: 'food-groceries' }, update: {}, create: { name: 'Food & Groceries', slug: 'food-groceries', imageUrl: 'https://picsum.photos/seed/food/800/400', sortOrder: 3 } }),
    db.category.upsert({ where: { slug: 'home-living' }, update: {}, create: { name: 'Home & Living', slug: 'home-living', imageUrl: 'https://picsum.photos/seed/home/800/400', sortOrder: 4 } }),
    db.category.upsert({ where: { slug: 'beauty-health' }, update: {}, create: { name: 'Beauty & Health', slug: 'beauty-health', imageUrl: 'https://picsum.photos/seed/beauty/800/400', sortOrder: 5 } }),
  ]);

  const subCats = await Promise.all([
    // Fashion subcategories
    db.category.upsert({ where: { slug: 'womens-clothing' }, update: {}, create: { name: "Women's Clothing", slug: 'womens-clothing', parentId: topCats[0]!.id, sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'mens-clothing' }, update: {}, create: { name: "Men's Clothing", slug: 'mens-clothing', parentId: topCats[0]!.id, sortOrder: 2 } }),
    db.category.upsert({ where: { slug: 'shoes' }, update: {}, create: { name: 'Shoes', slug: 'shoes', parentId: topCats[0]!.id, sortOrder: 3 } }),
    // Electronics
    db.category.upsert({ where: { slug: 'smartphones' }, update: {}, create: { name: 'Smartphones', slug: 'smartphones', parentId: topCats[1]!.id, sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'laptops' }, update: {}, create: { name: 'Laptops', slug: 'laptops', parentId: topCats[1]!.id, sortOrder: 2 } }),
    db.category.upsert({ where: { slug: 'accessories' }, update: {}, create: { name: 'Accessories', slug: 'accessories', parentId: topCats[1]!.id, sortOrder: 3 } }),
    // Food
    db.category.upsert({ where: { slug: 'fresh-produce' }, update: {}, create: { name: 'Fresh Produce', slug: 'fresh-produce', parentId: topCats[2]!.id, sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'pantry' }, update: {}, create: { name: 'Pantry', slug: 'pantry', parentId: topCats[2]!.id, sortOrder: 2 } }),
    db.category.upsert({ where: { slug: 'beverages' }, update: {}, create: { name: 'Beverages', slug: 'beverages', parentId: topCats[2]!.id, sortOrder: 3 } }),
    // Home
    db.category.upsert({ where: { slug: 'furniture' }, update: {}, create: { name: 'Furniture', slug: 'furniture', parentId: topCats[3]!.id, sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'kitchen' }, update: {}, create: { name: 'Kitchen', slug: 'kitchen', parentId: topCats[3]!.id, sortOrder: 2 } }),
    // Beauty
    db.category.upsert({ where: { slug: 'skincare' }, update: {}, create: { name: 'Skincare', slug: 'skincare', parentId: topCats[4]!.id, sortOrder: 1 } }),
    db.category.upsert({ where: { slug: 'haircare' }, update: {}, create: { name: 'Haircare', slug: 'haircare', parentId: topCats[4]!.id, sortOrder: 2 } }),
    db.category.upsert({ where: { slug: 'supplements' }, update: {}, create: { name: 'Supplements', slug: 'supplements', parentId: topCats[4]!.id, sortOrder: 3 } }),
    db.category.upsert({ where: { slug: 'cosmetics' }, update: {}, create: { name: 'Cosmetics', slug: 'cosmetics', parentId: topCats[4]!.id, sortOrder: 4 } }),
  ]);

  // ─── PRODUCTS ─────────────────────────────────────────────────────────────
  type ProductSeed = { name: string; slug: string; sku: string; price: number; description: string; categoryId: string; vendorId: string; tags: string[]; isFeatured?: boolean };

  const productSeeds: ProductSeed[] = [
    // Cape Town Boutique (vendor 0) - Fashion
    { name: 'Shweshwe Summer Dress', slug: 'shweshwe-summer-dress', sku: 'CTB-001', price: 649.99, description: 'Beautiful traditional Shweshwe fabric dress perfect for summer events', categoryId: subCats[0]!.id, vendorId: vendors[0]!.id, tags: ['dress', 'african', 'summer'], isFeatured: true },
    { name: 'Ankara Print Blouse', slug: 'ankara-print-blouse', sku: 'CTB-002', price: 349.99, description: 'Vibrant Ankara print blouse, available in multiple sizes', categoryId: subCats[0]!.id, vendorId: vendors[0]!.id, tags: ['blouse', 'african', 'ankara'] },
    { name: 'Chinos Slim Fit', slug: 'chinos-slim-fit', sku: 'CTB-003', price: 499.99, description: 'Premium slim fit chinos perfect for casual and semi-formal occasions', categoryId: subCats[1]!.id, vendorId: vendors[0]!.id, tags: ['pants', 'casual', 'menswear'] },
    { name: 'Leather Sandals', slug: 'leather-sandals', sku: 'CTB-004', price: 299.99, description: 'Genuine leather sandals, handcrafted in Cape Town', categoryId: subCats[2]!.id, vendorId: vendors[0]!.id, tags: ['sandals', 'leather', 'handmade'] },
    { name: 'Kente Scarf', slug: 'kente-scarf', sku: 'CTB-005', price: 189.99, description: 'Authentic Kente weave scarf in traditional colours', categoryId: subCats[0]!.id, vendorId: vendors[0]!.id, tags: ['scarf', 'kente', 'accessories'] },
    { name: 'Linen Shirt Men', slug: 'linen-shirt-men', sku: 'CTB-006', price: 429.99, description: 'Breathable linen shirt perfect for South African summers', categoryId: subCats[1]!.id, vendorId: vendors[0]!.id, tags: ['shirt', 'linen', 'summer'] },
    { name: 'Beaded Necklace', slug: 'beaded-necklace', sku: 'CTB-007', price: 149.99, description: 'Handmade Zulu beaded necklace, unique piece', categoryId: subCats[0]!.id, vendorId: vendors[0]!.id, tags: ['jewellery', 'beaded', 'zulu'] },
    { name: 'Canvas Sneakers', slug: 'canvas-sneakers', sku: 'CTB-008', price: 379.99, description: 'Classic canvas sneakers with African-inspired design', categoryId: subCats[2]!.id, vendorId: vendors[0]!.id, tags: ['sneakers', 'shoes', 'casual'] },
    { name: 'Maxi Skirt Wrap', slug: 'maxi-skirt-wrap', sku: 'CTB-009', price: 279.99, description: 'Versatile maxi wrap skirt in Capulana print', categoryId: subCats[0]!.id, vendorId: vendors[0]!.id, tags: ['skirt', 'capulana', 'womens'] },
    { name: 'Dashiki Top', slug: 'dashiki-top', sku: 'CTB-010', price: 219.99, description: 'Traditional Dashiki top in bright festival colours', categoryId: subCats[1]!.id, vendorId: vendors[0]!.id, tags: ['dashiki', 'african', 'top'] },

    // Tech Gadgets ZA (vendor 1) - Electronics
    { name: 'Samsung Galaxy A55', slug: 'samsung-galaxy-a55', sku: 'TGZ-001', price: 12999.99, description: '6.6" AMOLED display, 50MP camera, 5000mAh battery — perfect mid-range smartphone', categoryId: subCats[3]!.id, vendorId: vendors[1]!.id, tags: ['samsung', 'android', 'smartphone'], isFeatured: true },
    { name: 'Wireless Earbuds Pro', slug: 'wireless-earbuds-pro', sku: 'TGZ-002', price: 1299.99, description: 'True wireless earbuds with active noise cancellation, 30hr battery life', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['earbuds', 'wireless', 'audio'] },
    { name: 'Laptop Stand Aluminium', slug: 'laptop-stand-aluminium', sku: 'TGZ-003', price: 549.99, description: 'Adjustable aluminium laptop stand for ergonomic home office setup', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['laptop', 'stand', 'office'] },
    { name: 'USB-C Hub 7-in-1', slug: 'usb-c-hub-7in1', sku: 'TGZ-004', price: 799.99, description: '7-in-1 USB-C hub: HDMI 4K, 3x USB-A, SD card, PD charging', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['usb', 'hub', 'accessories'] },
    { name: 'Mechanical Keyboard', slug: 'mechanical-keyboard', sku: 'TGZ-005', price: 1899.99, description: 'TKL mechanical keyboard with Cherry MX switches, RGB backlight', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['keyboard', 'mechanical', 'gaming'] },
    { name: 'Portable Power Bank 20000mAh', slug: 'power-bank-20000', sku: 'TGZ-006', price: 699.99, description: '20000mAh power bank with 65W fast charging, 3 ports', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['powerbank', 'charging', 'portable'] },
    { name: 'Smart Watch Fitness', slug: 'smart-watch-fitness', sku: 'TGZ-007', price: 2499.99, description: 'GPS smartwatch with heart rate monitor, sleep tracking, 7-day battery', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['smartwatch', 'fitness', 'gps'], isFeatured: true },
    { name: 'Gaming Mouse Wireless', slug: 'gaming-mouse-wireless', sku: 'TGZ-008', price: 999.99, description: 'Wireless gaming mouse, 25600 DPI, 70hr battery, ultra-light design', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['mouse', 'gaming', 'wireless'] },
    { name: 'Monitor 27" IPS', slug: 'monitor-27-ips', sku: 'TGZ-009', price: 5499.99, description: '27" IPS monitor, 2K resolution, 165Hz refresh rate, 1ms response time', categoryId: subCats[4]!.id, vendorId: vendors[1]!.id, tags: ['monitor', 'display', 'gaming'] },
    { name: 'Webcam 4K Ultra HD', slug: 'webcam-4k-ultra-hd', sku: 'TGZ-010', price: 1599.99, description: '4K webcam with built-in ring light and noise-cancelling microphone', categoryId: subCats[5]!.id, vendorId: vendors[1]!.id, tags: ['webcam', '4k', 'streaming'] },

    // Fresh Organics (vendor 2) - Food
    { name: 'Organic Avocado Box (6)', slug: 'organic-avocado-box-6', sku: 'FO-001', price: 89.99, description: 'Fresh farm-picked Hass avocados, ripened to perfection, box of 6', categoryId: subCats[6]!.id, vendorId: vendors[2]!.id, tags: ['avocado', 'organic', 'fresh'] },
    { name: 'Rooibos Tea Gift Set', slug: 'rooibos-tea-gift-set', sku: 'FO-002', price: 249.99, description: 'Premium Cederberg Rooibos tea collection — 5 unique blends, beautifully packaged', categoryId: subCats[8]!.id, vendorId: vendors[2]!.id, tags: ['rooibos', 'tea', 'giftset'], isFeatured: true },
    { name: 'Organic Honey Raw 500g', slug: 'organic-honey-raw-500g', sku: 'FO-003', price: 129.99, description: 'Pure raw honey from Karoo bee farms, unprocessed and packed with nutrients', categoryId: subCats[7]!.id, vendorId: vendors[2]!.id, tags: ['honey', 'organic', 'raw'] },
    { name: 'Farm Fresh Eggs Dozen', slug: 'farm-fresh-eggs-dozen', sku: 'FO-004', price: 69.99, description: 'Free-range eggs from happy hens on our Stellenbosch partner farm', categoryId: subCats[6]!.id, vendorId: vendors[2]!.id, tags: ['eggs', 'free-range', 'fresh'] },
    { name: 'Biltong Pack 200g', slug: 'biltong-pack-200g', sku: 'FO-005', price: 139.99, description: 'Traditional beef biltong, hand-spiced with SA herbs, air-dried for 5 days', categoryId: subCats[7]!.id, vendorId: vendors[2]!.id, tags: ['biltong', 'beef', 'snack'] },
    { name: 'Seasonal Veggie Box', slug: 'seasonal-veggie-box', sku: 'FO-006', price: 199.99, description: 'Weekly box of 8 seasonal organic vegetables, sourced from local farms', categoryId: subCats[6]!.id, vendorId: vendors[2]!.id, tags: ['vegetables', 'organic', 'seasonal'] },
    { name: 'Sourdough Bread Loaf', slug: 'sourdough-bread-loaf', sku: 'FO-007', price: 59.99, description: 'Traditional stone-ground sourdough, fermented 48 hours, baked fresh daily', categoryId: subCats[7]!.id, vendorId: vendors[2]!.id, tags: ['bread', 'sourdough', 'artisan'] },
    { name: 'Kombucha Variety Pack', slug: 'kombucha-variety-pack', sku: 'FO-008', price: 179.99, description: '6-bottle kombucha variety pack — ginger, berry, lemon, original', categoryId: subCats[8]!.id, vendorId: vendors[2]!.id, tags: ['kombucha', 'probiotic', 'drinks'] },
    { name: 'Protea Flower Fynbos Honey', slug: 'protea-fynbos-honey', sku: 'FO-009', price: 189.99, description: 'Rare monofloral Protea honey from Overberg — limited seasonal availability', categoryId: subCats[7]!.id, vendorId: vendors[2]!.id, tags: ['honey', 'protea', 'rare'] },
    { name: 'Organic Medjool Dates 500g', slug: 'organic-medjool-dates', sku: 'FO-010', price: 149.99, description: 'Premium Medjool dates, sun-ripened in the Northern Cape, naturally sweet', categoryId: subCats[7]!.id, vendorId: vendors[2]!.id, tags: ['dates', 'organic', 'snack'] },
  ];

  const products = await Promise.all(productSeeds.map((p, i) =>
    db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        ...p,
        stock: 50 + Math.floor(Math.random() * 100),
        isPublished: true,
        isFeatured: p.isFeatured ?? false,
        averageRating: 3.5 + Math.random() * 1.5,
        reviewCount: Math.floor(Math.random() * 30),
        totalSold: Math.floor(Math.random() * 200),
        images: {
          create: [
            { url: `https://picsum.photos/seed/${p.slug}/800/600`, isPrimary: true, sortOrder: 0, altText: p.name },
            { url: `https://picsum.photos/seed/${p.slug}-2/800/600`, isPrimary: false, sortOrder: 1, altText: `${p.name} view 2` },
          ],
        },
      },
    }),
  ));

  // ─── SITE SETTINGS ────────────────────────────────────────────────────────
  await db.siteSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton', maintenanceMode: false, platformFeePercent: 10, currency: 'ZAR', currencySymbol: 'R', supportEmail: 'support@shopnova.co.za', maxProductImages: 8, defaultDeliveryFee: 60 },
  });

  console.log(`✅ Seeded:
  - 1 Super Admin
  - 3 Vendors with stores
  - 5 Customers with addresses
  - 2 Delivery Agents
  - ${topCats.length} top-level categories + ${subCats.length} subcategories
  - ${products.length} products with images
  - Site Settings singleton`);
}

main()
  .catch(e => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => db.$disconnect());
