import { IMessageParser, ParsedCustomerInfo } from "./types";
import { DynamicParser } from "./strategies/dynamic.parser";
import { RegexFallbackParser } from "./strategies/regex-fallback.parser";

export class MessageParserManager {
  private strategies: IMessageParser[] = [];

  constructor() {
    // Ưu tiên DynamicParser (quét theo alias & ngữ cảnh). 
    // Nếu có trường nào trống, RegexFallbackParser sẽ quét tự do để bổ sung (sđt, cccd, email).
    this.strategies.push(new DynamicParser());
    this.strategies.push(new RegexFallbackParser());
  }

  /**
   * Đăng ký thêm strategy mới mà không cần sửa đổi các strategy cũ
   */
  registerStrategy(strategy: IMessageParser): void {
    this.strategies.push(strategy);
  }

  /**
   * Quét văn bản qua tất cả strategies và merge kết quả thu được.
   */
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

    for (const strategy of this.strategies) {
      const parsed = strategy.parse(text);

      // Trộn dữ liệu động: chỉ cập nhật nếu trường hiện tại đang null và kết quả parse mới có dữ liệu
      const keys = Object.keys(result) as (keyof ParsedCustomerInfo)[];
      for (const key of keys) {
        if (result[key] === null && parsed[key] !== null) {
          (result as any)[key] = parsed[key];
        }
      }
    }

    return result;
  }
}
