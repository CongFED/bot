export interface CreateCustomerDTO {
  telegramId: bigint | number;
  fullName?: string | null;
  cccd?: string | null;
  cmnd?: string | null;
  phone?: string | null;
  email?: string | null;
  permanentAddress?: string | null;
  currentAddress?: string | null;
  companyName?: string | null;
  companyAddress?: string | null;
  position?: string | null;
  income?: string | null;
  motherName?: string | null;
  reference1Name?: string | null;
  reference1Relationship?: string | null;
  reference1Phone?: string | null;
  reference2Name?: string | null;
  reference2Relationship?: string | null;
  reference2Phone?: string | null;
}

export interface CustomerDTO {
  id: number;
  telegramId: string;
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
  reference1Name: string | null;
  reference1Relationship: string | null;
  reference1Phone: string | null;
  reference2Name: string | null;
  reference2Relationship: string | null;
  reference2Phone: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerResponse {
  success: boolean;
  message: string;
  data?: CustomerDTO | null;
}
