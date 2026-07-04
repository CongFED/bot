export interface FieldConfig {
  key: string;
  aliases: string[];
  isRequired?: boolean;
  context?: string; // Xác định ngữ cảnh (ví dụ: 'reference1', 'reference2' hoặc 'customer')
}

export const CUSTOMER_FIELDS: FieldConfig[] = [
  {
    key: "fullName",
    aliases: ["họ và tên", "họ tên", "tên khách hàng", "tên", "fullname"],
    isRequired: true,
  },
  {
    key: "cccd",
    aliases: ["cccd", "số cccd", "căn cước công dân", "căn cước"],
    isRequired: true,
  },
  {
    key: "cmnd",
    aliases: ["cmnd", "số cmnd", "chứng minh nhân dân", "chứng minh thư"],
  },
  {
    key: "phone",
    aliases: ["sđt", "sdt", "số điện thoại", "điện thoại", "phone", "tel"],
  },
  {
    key: "email",
    aliases: ["email", "gmail", "thư điện tử", "mail"],
  },
  {
    key: "permanentAddress",
    aliases: ["địa chỉ thường trú", "thường trú", "địa chỉ hộ khẩu", "hộ khẩu thường trú", "hộ khẩu"],
  },
  {
    key: "currentAddress",
    aliases: ["địa chỉ hiện tại", "địa chỉ hiện trú", "nơi ở hiện tại", "hiện tại", "tạm trú", "địa chỉ tạm trú"],
  },
  {
    key: "companyName",
    aliases: ["tên công ty", "công ty", "nơi làm việc", "tên doanh nghiệp", "doanh nghiệp"],
  },
  {
    key: "companyAddress",
    aliases: ["địa chỉ công ty", "địa chỉ nơi làm việc", "địa chỉ làm việc"],
  },
  {
    key: "position",
    aliases: ["chức vụ", "vị trí", "chức danh", "vị trí công việc"],
  },
  {
    key: "income",
    aliases: ["thu nhập", "lương", "thu nhập hàng tháng", "lương hàng tháng"],
  },
  {
    key: "motherName",
    aliases: ["họ tên mẹ", "tên mẹ", "mẹ", "họ và tên mẹ"],
  },
  
  // Định nghĩa ngữ cảnh cho các trường tham chiếu 1
  {
    key: "reference1Name",
    aliases: ["họ tên", "họ và tên", "tên"],
    context: "reference1",
  },
  {
    key: "reference1Relationship",
    aliases: ["quan hệ", "quan hệ người tham chiếu 1", "mối quan hệ"],
    context: "reference1",
  },
  {
    key: "reference1Phone",
    aliases: ["sđt", "sdt", "số điện thoại", "phone"],
    context: "reference1",
  },

  // Định nghĩa ngữ cảnh cho các trường tham chiếu 2
  {
    key: "reference2Name",
    aliases: ["họ tên", "họ và tên", "tên"],
    context: "reference2",
  },
  {
    key: "reference2Relationship",
    aliases: ["quan hệ", "quan hệ người tham chiếu 2", "mối quan hệ"],
    context: "reference2",
  },
  {
    key: "reference2Phone",
    aliases: ["sđt", "sdt", "số điện thoại", "phone"],
    context: "reference2",
  },
];
