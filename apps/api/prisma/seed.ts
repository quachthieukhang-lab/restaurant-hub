// Seed dữ liệu demo: `pnpm db:seed`. Bỏ qua nếu DB đã có chi nhánh.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/common/password.js';
import { timeToDate } from '../src/common/time.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  AREAS,
  BRANCHES,
  CATEGORIES,
  CUSTOMERS,
  EMPLOYEES,
  INGREDIENTS,
  MENU_IMAGES,
  MENU_ITEMS,
  MODIFIER_GROUPS,
  PAYMENT_METHODS,
  PERMISSIONS,
  ROLES,
  SHIFTS,
  SUPPLIERS,
} from './seed-data.js';

const DAY_MS = 86_400_000;

async function seedIdentity(prisma: PrismaClient) {
  const permissions = await Promise.all(
    PERMISSIONS.map(([code, module, description]) =>
      prisma.permission.create({ data: { code, module, description } }),
    ),
  );
  const permissionId = new Map(permissions.map((p) => [p.code, p.id]));

  const roleId = new Map<string, number>();
  for (const role of ROLES) {
    const codes =
      role.permissions === 'all' ? [...permissionId.keys()] : role.permissions;
    const row = await prisma.role.create({
      data: {
        code: role.code,
        name: role.name,
        permissions: {
          create: codes.map((code) => ({
            permissionId: permissionId.get(code)!,
          })),
        },
      },
    });
    roleId.set(role.code, row.id);
  }

  const branches = [];
  for (const branch of BRANCHES) {
    branches.push(
      await prisma.branch.create({
        data: {
          ...branch,
          openTime: timeToDate('07:00'),
          closeTime: timeToDate('23:00'),
        },
      }),
    );
  }

  const sharedPassword = process.env.SEED_EMPLOYEE_PASSWORD;
  for (const [i, e] of EMPLOYEES.entries()) {
    await prisma.employee.create({
      data: {
        code: e.code,
        fullName: e.fullName,
        phone: `090000${String(i + 1).padStart(4, '0')}`,
        email: `${e.code.toLowerCase()}@saffronhouse.example`,
        passwordHash: await hashPassword(
          sharedPassword || randomBytes(18).toString('base64url'),
        ),
        hireDate: new Date(Date.now() - (400 - i * 30) * DAY_MS),
        hourlyRate: e.rate,
        branchId: branches[e.branch].id,
        roleId: roleId.get(e.role)!,
      },
    });
  }

  for (const branch of branches) {
    for (const s of SHIFTS) {
      await prisma.shift.create({
        data: {
          branchId: branch.id,
          name: s.name,
          startTime: timeToDate(s.start),
          endTime: timeToDate(s.end),
        },
      });
    }
  }
  return branches;
}

async function seedFloor(prisma: PrismaClient, branchIds: number[]) {
  for (const [b, branchId] of branchIds.entries()) {
    for (const area of AREAS) {
      await prisma.area.create({
        data: {
          branchId,
          name: area.name,
          floor: area.floor,
          tables: {
            create: area.tables.map(([tableNumber, capacity]) => ({
              tableNumber,
              capacity,
              qrCode: `HQ${b + 1}-${tableNumber}`,
            })),
          },
        },
      });
    }
  }
}

async function seedMenuAndStock(prisma: PrismaClient, branchIds: number[]) {
  const categories = [];
  for (const [sortOrder, name] of CATEGORIES.entries()) {
    categories.push(
      await prisma.category.create({ data: { name, sortOrder } }),
    );
  }

  const groupId = new Map<string, number>();
  for (const g of MODIFIER_GROUPS) {
    const row = await prisma.modifierGroup.create({
      data: {
        name: g.name,
        minSelect: g.min,
        maxSelect: g.max,
        options: {
          create: g.options.map(([name, extraPrice, isDefault]) => ({
            name,
            extraPrice,
            isDefault,
          })),
        },
      },
    });
    groupId.set(g.key, row.id);
  }

  const ingredientId = new Map<string, number>();
  for (const [code, name, unit, costPerUnit, minStock, onHand] of INGREDIENTS) {
    const row = await prisma.ingredient.create({
      data: { code, name, unit, costPerUnit, shelfLifeDays: 7 },
    });
    ingredientId.set(code, row.id);
    for (const branchId of branchIds) {
      await prisma.inventory.create({
        data: {
          branchId,
          ingredientId: row.id,
          quantityOnHand: onHand,
          minStock,
          reorderQuantity: minStock * 3,
        },
      });
    }
  }

  for (const item of MENU_ITEMS) {
    await prisma.menuItem.create({
      data: {
        sku: item.sku,
        name: item.name,
        description: item.description,
        imageUrl: MENU_IMAGES[item.sku] ?? null,
        basePrice: item.price,
        prepTimeMin: item.prep,
        kitchenStation: item.station,
        categoryId: categories[item.category].id,
        modifierGroups: {
          create: item.modifiers.map((key, sortOrder) => ({
            groupId: groupId.get(key)!,
            sortOrder,
          })),
        },
        recipes: {
          create: item.recipe.map(([code, quantityRequired]) => ({
            ingredientId: ingredientId.get(code)!,
            quantityRequired,
            wasteRate: 0.05,
          })),
        },
      },
    });
  }

  await prisma.supplier.createMany({ data: SUPPLIERS });
}

async function seedSales(prisma: PrismaClient, branchId: number) {
  await prisma.paymentMethod.createMany({
    data: PAYMENT_METHODS.map(([code, name]) => ({ code, name })),
  });

  const now = Date.now();
  await prisma.promotion.createMany({
    data: [
      {
        code: 'CHAOMUNG10',
        name: 'Chào mừng khách mới - giảm 10%',
        discountType: 'PERCENT',
        discountValue: 10,
        minOrderAmount: 200_000,
        maxDiscount: 100_000,
        usageLimit: 500,
        startAt: new Date(now - 30 * DAY_MS),
        endAt: new Date(now + 60 * DAY_MS),
      },
      {
        code: 'GIAM50K',
        name: 'Giảm 50.000đ cho hóa đơn từ 500.000đ',
        discountType: 'FIXED',
        discountValue: 50_000,
        minOrderAmount: 500_000,
        startAt: new Date(now - 7 * DAY_MS),
        endAt: new Date(now + 30 * DAY_MS),
      },
    ],
  });

  const customers = [];
  for (const [fullName, phone, membershipTier, loyaltyPoints] of CUSTOMERS) {
    customers.push(
      await prisma.customer.create({
        data: { fullName, phone, membershipTier, loyaltyPoints },
      }),
    );
  }

  const tables = await prisma.restaurantTable.findMany({
    where: { area: { branchId }, tableNumber: { in: ['A06', 'V01'] } },
  });
  const today = new Date();
  for (const [i, table] of tables.entries()) {
    const arrival = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      19 + i,
      0,
    );
    await prisma.reservation.create({
      data: {
        branchId,
        customerId: customers[i].id,
        arrivalTime: arrival,
        guestCount: table.capacity - 1,
        specialRequest: i === 0 ? 'Sinh nhật, chuẩn bị bánh' : null,
        status: 'CONFIRMED',
        tables: { create: [{ tableId: table.id }] },
      },
    });
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
  try {
    if (await prisma.branch.count()) {
      process.stdout.write('Database already seeded, skipping.\n');
      return;
    }
    const branches = await seedIdentity(prisma);
    const branchIds = branches.map((b) => b.id);
    await seedFloor(prisma, branchIds);
    await seedMenuAndStock(prisma, branchIds);
    await seedSales(prisma, branchIds[0]);
    process.stdout.write('Seed completed.\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.stack : String(error)}\n`,
  );
  process.exit(1);
});
