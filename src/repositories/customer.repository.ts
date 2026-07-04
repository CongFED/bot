import { prisma } from "../database/prisma";
import { logger } from "../utils/logger";
import { CreateCustomerDTO } from "../dtos/customer.dto";

export class CustomerRepository {
  /**
   * Tìm Customer bằng Telegram ID
   */
  async findByTelegramId(telegramId: number | bigint) {
    const id = BigInt(telegramId);
    return prisma.customer.findFirst({
      where: { telegramId: id },
      orderBy: { createdAt: "desc" },
      include: { images: true },
    });
  }

  /**
   * Tìm Customer bằng CCCD
   */
  async findByCccd(cccd: string) {
    return prisma.customer.findFirst({
      where: { cccd },
      include: { images: true },
    });
  }

  /**
   * Tạo Customer mới
   */
  async create(data: CreateCustomerDTO) {
    const tId = BigInt(data.telegramId);
    logger.info(`Inserting new customer for Telegram ID: ${tId.toString()}`);
    
    return prisma.customer.create({
      data: {
        telegramId: tId,
        fullName: data.fullName || null,
        cccd: data.cccd || null,
        cmnd: data.cmnd || null,
        phone: data.phone || null,
        email: data.email || null,
        permanentAddress: data.permanentAddress || null,
        currentAddress: data.currentAddress || null,
        companyName: data.companyName || null,
        companyAddress: data.companyAddress || null,
        position: data.position || null,
        income: data.income || null,
        motherName: data.motherName || null,
        reference1Name: data.reference1Name || null,
        reference1Relationship: data.reference1Relationship || null,
        reference1Phone: data.reference1Phone || null,
        reference2Name: data.reference2Name || null,
        reference2Relationship: data.reference2Relationship || null,
        reference2Phone: data.reference2Phone || null,
      },
    });
  }

  /**
   * Cập nhật thông tin Customer theo ID hệ thống
   */
  async update(id: number, data: Partial<CreateCustomerDTO>) {
    logger.info(`Updating customer ID: ${id}`);
    const updateData: Record<string, any> = {};
    
    if (data.telegramId !== undefined) updateData.telegramId = BigInt(data.telegramId);
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.cccd !== undefined) updateData.cccd = data.cccd;
    if (data.cmnd !== undefined) updateData.cmnd = data.cmnd;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.permanentAddress !== undefined) updateData.permanentAddress = data.permanentAddress;
    if (data.currentAddress !== undefined) updateData.currentAddress = data.currentAddress;
    if (data.companyName !== undefined) updateData.companyName = data.companyName;
    if (data.companyAddress !== undefined) updateData.companyAddress = data.companyAddress;
    if (data.position !== undefined) updateData.position = data.position;
    if (data.income !== undefined) updateData.income = data.income;
    if (data.motherName !== undefined) updateData.motherName = data.motherName;
    if (data.reference1Name !== undefined) updateData.reference1Name = data.reference1Name;
    if (data.reference1Relationship !== undefined) updateData.reference1Relationship = data.reference1Relationship;
    if (data.reference1Phone !== undefined) updateData.reference1Phone = data.reference1Phone;
    if (data.reference2Name !== undefined) updateData.reference2Name = data.reference2Name;
    if (data.reference2Relationship !== undefined) updateData.reference2Relationship = data.reference2Relationship;
    if (data.reference2Phone !== undefined) updateData.reference2Phone = data.reference2Phone;

    return prisma.customer.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Xóa Customer theo ID hệ thống
   */
  async delete(id: number) {
    logger.info(`Deleting customer ID: ${id}`);
    return prisma.customer.delete({
      where: { id },
    });
  }

  /**
   * Tìm kiếm Customer khớp tên (tương đối) và 4 số cuối CCCD
   */
  async searchByNameAndCccdSuffix(name: string, suffix: string) {
    logger.info(`Searching database for customer name contains: "${name}" and CCCD ends with: "${suffix}"`);
    return prisma.customer.findMany({
      where: {
        fullName: {
          contains: name,
        },
        cccd: {
          endsWith: suffix,
        },
      },
      include: {
        images: true,
      },
    });
  }

  /**
   * Tạo mới hoặc cập nhật thông tin Customer dựa trên Telegram ID (tương thích ngược)
   */
  async upsertByTelegramId(telegramId: number | bigint, data: Omit<CreateCustomerDTO, "telegramId">) {
    const id = BigInt(telegramId);
    logger.info(`Upserting customer for Telegram ID: ${id.toString()}`);

    const updateData: Record<string, any> = {};
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.cccd !== undefined) updateData.cccd = data.cccd;
    if (data.cmnd !== undefined) updateData.cmnd = data.cmnd;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.permanentAddress !== undefined) updateData.permanentAddress = data.permanentAddress;
    if (data.currentAddress !== undefined) updateData.currentAddress = data.currentAddress;
    if (data.companyName !== undefined) updateData.companyName = data.companyName;
    if (data.companyAddress !== undefined) updateData.companyAddress = data.companyAddress;
    if (data.position !== undefined) updateData.position = data.position;
    if (data.income !== undefined) updateData.income = data.income;
    if (data.motherName !== undefined) updateData.motherName = data.motherName;
    if (data.reference1Name !== undefined) updateData.reference1Name = data.reference1Name;
    if (data.reference1Relationship !== undefined) updateData.reference1Relationship = data.reference1Relationship;
    if (data.reference1Phone !== undefined) updateData.reference1Phone = data.reference1Phone;
    if (data.reference2Name !== undefined) updateData.reference2Name = data.reference2Name;
    if (data.reference2Relationship !== undefined) updateData.reference2Relationship = data.reference2Relationship;
    if (data.reference2Phone !== undefined) updateData.reference2Phone = data.reference2Phone;

    const existing = await prisma.customer.findFirst({
      where: { telegramId: id },
      orderBy: { createdAt: "desc" },
    });

    if (existing) {
      return prisma.customer.update({
        where: { id: existing.id },
        data: updateData,
      });
    } else {
      return prisma.customer.create({
        data: {
          telegramId: id,
          fullName: data.fullName || null,
          cccd: data.cccd || null,
          cmnd: data.cmnd || null,
          phone: data.phone || null,
          email: data.email || null,
          permanentAddress: data.permanentAddress || null,
          currentAddress: data.currentAddress || null,
          companyName: data.companyName || null,
          companyAddress: data.companyAddress || null,
          position: data.position || null,
          income: data.income || null,
          motherName: data.motherName || null,
          reference1Name: data.reference1Name || null,
          reference1Relationship: data.reference1Relationship || null,
          reference1Phone: data.reference1Phone || null,
          reference2Name: data.reference2Name || null,
          reference2Relationship: data.reference2Relationship || null,
          reference2Phone: data.reference2Phone || null,
        },
      });
    }
  }
}
