import { MessageParserManager } from "../../src/parsers/message-parser.manager";

describe("MessageParserManager Unit Tests", () => {
  let parserManager: MessageParserManager;

  beforeEach(() => {
    parserManager = new MessageParserManager();
  });

  test("should extract fields correctly with standard key-value format (using colons)", () => {
    const text = `
      Họ tên: Nguyễn Văn A
      CCCD: 012345678901
      SĐT: 0987654321
      Email: nguyenwana@example.com
      Địa chỉ thường trú: 123 Đường ABC, Phường XYZ, Quận 1, TP. HCM
      Địa chỉ hiện tại: 456 Đường DEF, TP. HCM
    `;

    const result = parserManager.parse(text);

    expect(result.fullName).toBe("Nguyễn Văn A");
    expect(result.cccd).toBe("012345678901");
    expect(result.phone).toBe("0987654321");
    expect(result.email).toBe("nguyenwana@example.com");
    expect(result.permanentAddress).toBe("123 Đường ABC, Phường XYZ, Quận 1, TP. HCM");
    expect(result.currentAddress).toBe("456 Đường DEF, TP. HCM");
  });

  test("should handle missing fields and return null", () => {
    const text = `
      Tên: Nguyễn Văn A
      CCCD: 079212345678
      SĐT:0909123456
      Gmail:
      Địa chỉ hiện tại:
    `;

    const result = parserManager.parse(text);

    expect(result.fullName).toBe("Nguyễn Văn A");
    expect(result.cccd).toBe("079212345678");
    expect(result.phone).toBe("0909123456");
    expect(result.email).toBeNull();
    expect(result.currentAddress).toBeNull();
  });

  test("should extract fields correctly with labeled line format (using dash and bullets)", () => {
    const text = `
      - Họ tên - Trần Thị B
      * CCCD - 109876543210
      + Số điện thoại - 0905111222
      • Email - tranthib@gmail.com
      - Địa chỉ thường trú - Đà Nẵng
    `;

    const result = parserManager.parse(text);

    expect(result.fullName).toBe("Trần Thị B");
    expect(result.cccd).toBe("109876543210");
    expect(result.phone).toBe("0905111222");
    expect(result.email).toBe("tranthib@gmail.com");
    expect(result.permanentAddress).toBe("Đà Nẵng");
  });

  test("should parse nested reference people contexts accurately", () => {
    const text = `
      Họ và tên: Nguyễn Khách Hàng
      CCCD: 035201111222
      Tên Công Ty: Công ty TNHH Giải Pháp Việt
      ĐỊA CHỈ CÔNG TY: Toà nhà Landmark 81, TP. HCM
      Thu nhập: 20 triệu/tháng
      
      Người tham chiếu 1:
      - Họ tên: Nguyễn Văn Tham Chiếu 1
      - Quan hệ: Đồng nghiệp
      - SĐT: 0911222333
      
      Người tham chiếu 2:
      - Họ tên: Trần Thị Tham Chiếu 2
      - Quan hệ: Mẹ ruột
      - SĐT: 0922333444
      
      Họ tên mẹ: Lê Thị Mẫu Thân
    `;

    const result = parserManager.parse(text);

    // Kiểm tra thông tin khách hàng chính
    expect(result.fullName).toBe("Nguyễn Khách Hàng");
    expect(result.cccd).toBe("035201111222");
    expect(result.companyName).toBe("Công ty TNHH Giải Pháp Việt");
    expect(result.companyAddress).toBe("Toà nhà Landmark 81, TP. HCM");
    expect(result.income).toBe("20 triệu/tháng");
    expect(result.motherName).toBe("Lê Thị Mẫu Thân");

    // Kiểm tra Người tham chiếu 1
    expect(result.reference1Name).toBe("Nguyễn Văn Tham Chiếu 1");
    expect(result.reference1Relationship).toBe("Đồng nghiệp");
    expect(result.reference1Phone).toBe("0911222333");

    // Kiểm tra Người tham chiếu 2
    expect(result.reference2Name).toBe("Trần Thị Tham Chiếu 2");
    expect(result.reference2Relationship).toBe("Mẹ ruột");
    expect(result.reference2Phone).toBe("0922333444");
  });

  test("should fallback to regex parsing in unstructured free text", () => {
    const text = `
      Xin chào, tôi tên là Lê Văn C. Số điện thoại liên hệ của tôi là +84912345678.
      Số căn cước công dân mới làm của tôi là 035201999999.
      Mọi người có thể gửi thư qua hòm mail levan_c@dev.com.vn nếu cần trao đổi thêm.
    `;

    const result = parserManager.parse(text);

    expect(result.cccd).toBe("035201999999");
    expect(result.phone).toBe("+84912345678");
    expect(result.email).toBe("levan_c@dev.com.vn");
    expect(result.fullName).toBeNull();
    expect(result.currentAddress).toBeNull();
  });

  test("should parse vertical formats (value on next line)", () => {
    const text = `
      Họ tên
      Nguyễn Hữu Dọc
      
      CCCD:
      079100111222
      
      SĐT
      0908888999
    `;

    const result = parserManager.parse(text);

    expect(result.fullName).toBe("Nguyễn Hữu Dọc");
    expect(result.cccd).toBe("079100111222");
    expect(result.phone).toBe("0908888999");
  });

  test("should return all nulls for empty or garbage inputs", () => {
    const text1 = "";
    const text2 = "Hôm nay trời đẹp quá, tôi đi dạo quanh hồ.";

    const result1 = parserManager.parse(text1);
    const result2 = parserManager.parse(text2);

    expect(result1.fullName).toBeNull();
    expect(result1.cccd).toBeNull();
    expect(result2.fullName).toBeNull();
    expect(result2.cccd).toBeNull();
  });

  test("should clean non-digits from CCCD and phone in key-value format", () => {
    const text = `
      CCCD: 035.201.888.777
      SĐT: (028) 38.29.38.29
    `;

    const result = parserManager.parse(text);

    expect(result.cccd).toBe("035201888777");
    expect(result.phone).toBe("02838293829");
  });
});
