export interface ParsedCustomerInfo {
  fullName: string | null;
  cccd: string | null;
  cmnd: string | null;
  phone: string | null;
  email: string | null;
  permanentAddress: string | null;
  currentAddress: string | null;
  companyName: string | null;
  companyAddress: string | null;
  position: string | null;
  income: string | null;
  motherName: string | null;
  
  // Tham chiếu 1
  reference1Name: string | null;
  reference1Relationship: string | null;
  reference1Phone: string | null;
  
  // Tham chiếu 2
  reference2Name: string | null;
  reference2Relationship: string | null;
  reference2Phone: string | null;
}

export interface IMessageParser {
  name: string;
  parse(text: string): ParsedCustomerInfo;
}
