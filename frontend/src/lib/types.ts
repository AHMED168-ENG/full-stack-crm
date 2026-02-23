export enum Role {
  ADMIN = "ADMIN",
  AGENT = "AGENT",
}

export enum LeadStatus {
  NEW = "NEW",
  IN_PROGRESS = "IN_PROGRESS",
  CLOSED = "CLOSED",
}

export enum MessageDirection {
  INBOUND = "INBOUND",
  OUTBOUND = "OUTBOUND",
}

export interface User {
  id: string;
  email: string;
  role: Role;
  tenantId: string;
  tenantName?: string;
}

export interface Lead {
  id: string;
  phone: string;
  name?: string;
  status: LeadStatus;
  assignedToUserId?: string;
  assignedTo?: {
    id: string;
    email: string;
    role: Role;
  };
  _count?: {
    messages: number;
  };
  updatedAt: string;
}

export interface Message {
  id: string;
  leadId: string;
  direction: MessageDirection;
  text: string;
  createdAt: string;
}
