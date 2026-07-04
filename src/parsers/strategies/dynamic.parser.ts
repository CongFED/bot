import { IMessageParser, ParsedCustomerInfo } from "../types";
import { CUSTOMER_FIELDS, FieldConfig } from "../../config/customer-fields";
import { logger } from "../../utils/logger";

export class DynamicParser implements IMessageParser {
  name = "DynamicParser";

  parse(text: string): ParsedCustomerInfo {
    const result: ParsedCustomerInfo = {
      fullName: null,
      cccd: null,
      cmnd: null,
      phone: null,
      email: null,
      permanentAddress: null,
      currentAddress: null,
      companyName: null,
      companyAddress: null,
      position: null,
      income: null,
      motherName: null,
      reference1Name: null,
      reference1Relationship: null,
      reference1Phone: null,
      reference2Name: null,
      reference2Relationship: null,
      reference2Phone: null,
    };

    if (!text) return result;

    const lines = text.split(/\r?\n/);
    let currentContext: "customer" | "reference1" | "reference2" = "customer";

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // 1. Làm sạch bullet points, số thứ tự ở đầu dòng (ví dụ: "1.", "12.", "-", "*", "+", "•")
      const cleanLine = line.replace(/^[-*+•\s\d.]+\s*/, "").trim();
      if (!cleanLine) continue;

      // 2. Kiểm tra thay đổi ngữ cảnh trực tiếp từ dòng hiện tại
      const lowerCleanLine = cleanLine.toLowerCase();
      if (lowerCleanLine.includes("người tham chiếu 1") || lowerCleanLine.includes("tham chiếu 1")) {
        currentContext = "reference1";
      } else if (lowerCleanLine.includes("người tham chiếu 2") || lowerCleanLine.includes("tham chiếu 2")) {
        currentContext = "reference2";
      }

      // 3. Tìm dấu phân tách (ưu tiên dấu hai chấm ':', sau đó đến dấu gạch ngang '-')
      let separatorIndex = cleanLine.indexOf(":");
      let hasColon = true;
      if (separatorIndex === -1) {
        // Tìm dấu gạch ngang '-' nhưng tránh nhầm lẫn nếu gạch ngang nằm trong nội dung
        const dashMatch = cleanLine.match(/\s+[-—]\s+/);
        if (dashMatch && dashMatch.index !== undefined) {
          separatorIndex = dashMatch.index + dashMatch[0].indexOf("-");
          hasColon = false;
        }
      }

      let rawKey = "";
      let rawValue = "";

      if (separatorIndex !== -1) {
        // Cú pháp ngang: Key và Value cùng 1 dòng
        rawKey = cleanLine.substring(0, separatorIndex).trim();
        rawValue = cleanLine.substring(separatorIndex + 1).trim();
      } else {
        // Cú pháp dọc: Có thể Key ở dòng này và Value ở dòng tiếp theo
        rawKey = cleanLine;
        // Kiểm tra xem dòng tiếp theo có tồn tại và không chứa dấu phân tách, đồng thời không khớp với key nào khác
        if (i + 1 < lines.length) {
          const nextLine = lines[i + 1].trim();
          const cleanNext = nextLine.replace(/^[-*+•\s\d.]+\s*/, "").trim();
          
          const nextHasSeparator = cleanNext.indexOf(":") !== -1 || cleanNext.match(/\s+[-—]\s+/) !== null;
          const nextIsKey = this.isAnyFieldKey(cleanNext);

          if (nextLine && !nextHasSeparator && !nextIsKey) {
            rawValue = cleanNext;
            i++; // Bỏ qua dòng tiếp theo trong vòng lặp chính
          }
        }
      }

      if (!rawKey) continue;

      const lowerKey = rawKey.toLowerCase();

      // Nếu gặp một trường đặc thù của khách hàng chính cấp 1, tự động reset context về customer
      const isParentField = this.isMainCustomerField(lowerKey);
      if (isParentField) {
        currentContext = "customer";
      }

      // 4. Đối chiếu với cấu hình CUSTOMER_FIELDS dưới ngữ cảnh hiện tại
      const matchedField = this.findMatchedField(lowerKey, currentContext);
      if (matchedField) {
        let finalValue = rawValue;

        // Chuẩn hóa CCCD/CMND/Phone (chỉ giữ số và dấu + nếu có)
        if (matchedField.key === "cccd" || matchedField.key === "cmnd") {
          finalValue = rawValue.replace(/\D/g, "");
        } else if (matchedField.key === "phone" || matchedField.key.endsWith("Phone")) {
          finalValue = rawValue.replace(/[^\d+]/g, "");
        }

        // Chỉ gán nếu có giá trị (không rỗng)
        if (finalValue) {
          (result as any)[matchedField.key] = finalValue;
        }
      }
    }

    return result;
  }

  /**
   * Tránh ký tự đặc biệt RegExp
   */
  private escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /**
   * Kiểm tra xem một chuỗi có phải là Key của bất kỳ trường nào trong config không
   */
  private isAnyFieldKey(text: string): boolean {
    const lower = text.toLowerCase();
    if (lower.length > 35 || lower.split(/\s+/).length > 6) {
      return false;
    }
    return CUSTOMER_FIELDS.some((field) =>
      field.aliases.some((alias) => {
        const regex = new RegExp(`(^|\\s)${this.escapeRegExp(alias)}(\\s|$)`);
        return regex.test(lower);
      })
    );
  }

  /**
   * Kiểm tra xem một key có thuộc về các trường chính của khách hàng (cấp 1) không
   * (Ngoại trừ fullName và phone để tránh reset sai ngữ cảnh khi parse người tham chiếu)
   */
  private isMainCustomerField(lowerKey: string): boolean {
    if (lowerKey.length > 35 || lowerKey.split(/\s+/).length > 6) {
      return false;
    }
    const specificFields = CUSTOMER_FIELDS.filter((f) => 
      !f.context && f.key !== "fullName" && f.key !== "phone"
    );
    return specificFields.some((field) =>
      field.aliases.some((alias) => {
        const regex = new RegExp(`(^|\\s)${this.escapeRegExp(alias)}(\\s|$)`);
        return regex.test(lowerKey);
      })
    );
  }

  /**
   * Tìm cấu hình field phù hợp theo Key và Ngữ cảnh hiện tại
   */
  private findMatchedField(
    lowerKey: string,
    context: "customer" | "reference1" | "reference2"
  ): FieldConfig | undefined {
    if (lowerKey.length > 35 || lowerKey.split(/\s+/).length > 6) {
      return undefined;
    }

    // Lọc các trường khớp ngữ cảnh
    const filteredFields = CUSTOMER_FIELDS.filter((field) => {
      if (context === "customer") return !field.context;
      return field.context === context;
    });

    // So khớp alias (ưu tiên khớp hoàn toàn trước)
    let matched = filteredFields.find((f) =>
      f.aliases.some((alias) => lowerKey === alias)
    );

    if (!matched) {
      matched = filteredFields.find((f) =>
        f.aliases.some((alias) => {
          const regex = new RegExp(`(^|\\s)${this.escapeRegExp(alias)}(\\s|$)`);
          return regex.test(lowerKey);
        })
      );
    }

    return matched;
  }
}
