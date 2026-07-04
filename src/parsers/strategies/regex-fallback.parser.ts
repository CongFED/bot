import { IMessageParser, ParsedCustomerInfo } from "../types";

export class RegexFallbackParser implements IMessageParser {
  name = "RegexFallbackParser";

  parse(text: string): ParsedCustomerInfo {
    const info: ParsedCustomerInfo = {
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

    if (!text) return info;

    // 1. Tìm Email
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emailMatch = text.match(emailRegex);
    if (emailMatch && emailMatch.length > 0) {
      info.email = emailMatch[0];
    }

    // 2. Tìm SĐT (Vietnam format: 03/05/07/08/09 hoặc +84/84 và 9 chữ số tiếp theo)
    const phoneRegex = /(?:\+84|84|0)(?:3|5|7|8|9)\d{8}\b/g;
    const phoneMatch = text.match(phoneRegex);
    if (phoneMatch && phoneMatch.length > 0) {
      info.phone = phoneMatch[0];
    }

    // 3. Tìm CCCD (12 chữ số) hoặc CMND (9 chữ số)
    const cccdRegex = /\b\d{12}\b|\b\d{9}\b/g;
    const cccdMatches = text.match(cccdRegex);
    if (cccdMatches) {
      const cccd12 = cccdMatches.find(m => m.length === 12);
      if (cccd12) {
        info.cccd = cccd12;
      } else if (cccdMatches.length > 0) {
        info.cccd = cccdMatches[0];
      }
    }

    return info;
  }
}
