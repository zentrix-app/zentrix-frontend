export enum SupportCategory {
  WITHDRAWAL = 'WITHDRAWAL',
  COMMISSION = 'COMMISSION',
  ACCOUNT = 'ACCOUNT',
  FEEDBACK = 'FEEDBACK',
  OTHER = 'OTHER'
}

export enum SupportStatus {
  OPEN = 'OPEN',
  ANSWERED = 'ANSWERED',
  CLOSED = 'CLOSED'
}

export enum SupportAuthor {
  MEMBER = 'MEMBER',
  ADMIN = 'ADMIN'
}

export interface SupportMessage {
  id: string;
  from: SupportAuthor;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  category: SupportCategory;
  subject: string;
  status: SupportStatus;
  // Trade ticket, withdrawal id or empty
  reference: string;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface NewSupportTicket {
  category: SupportCategory;
  subject: string;
  body: string;
  reference: string;
}
