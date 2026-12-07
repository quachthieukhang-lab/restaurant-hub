import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

const sampleCategory = { id: 1, parentId: null, name: 'Món chính', sortOrder: 0, isActive: true };

function createPrismaMock() {
  return {
    category: {
      findMany: vi.fn().mockResolvedValue([sampleCategory]),
      count: vi.fn().mockResolvedValue(1),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };
}

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [CategoriesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CategoriesService);
  });

  it('returns a page of categories with pagination meta', async () => {
    const result = await service.findAll({ page: 2, limit: 10 });

    expect(result).toEqual({ items: [sampleCategory], meta: { total: 1, page: 2, limit: 10 } });
    expect(prisma.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 }),
    );
  });

  it('returns a category by id', async () => {
    prisma.category.findUnique.mockResolvedValue(sampleCategory);

    await expect(service.findOne(1)).resolves.toEqual(sampleCategory);
  });

  it('throws NotFoundException when the category does not exist', async () => {
    prisma.category.findUnique.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a category from validated input', async () => {
    prisma.category.create.mockResolvedValue(sampleCategory);

    await service.create({ name: 'Món chính', sortOrder: 0, isActive: true });

    expect(prisma.category.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { name: 'Món chính', sortOrder: 0, isActive: true } }),
    );
  });
});
