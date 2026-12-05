export interface Product {
  id: number;
  name: string;
  description: string;
  unitPrice: number;
}

export const requestStatuses = ["Pending", "Approved", "Denied"] as const;
export type RequestStatus = typeof requestStatuses[number];

export interface ProductRequest {
  id: number;
  productName: string;
  quantity: number;
  status: RequestStatus;
  employeeName: string;
  managerName: string;
  managerRemarks: string | null;
  createdAt: string;
  reviewedAt: string | null;
}
