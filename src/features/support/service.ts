import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import type { PaginatedResult } from '@/lib/services/service-types';
import { SUPPORT_PAGE_SIZE } from './constants';
import { toSupportTicket } from './mappers';
import { createdTicketWireSchema, ticketListWireSchema, ticketWireSchema } from './schema';
import type { NewSupportTicket, SupportTicket } from './types';

const ticketPath = (id: string) => `/tickets/${encodeURIComponent(id)}`;

export class SupportService extends BaseService {
  constructor() {
    super('/api/support');
  }

  /** GET /api/v1/support/tickets */
  async listTickets(
    page: number,
    options?: RequestOptions
  ): Promise<PaginatedResult<SupportTicket>> {
    const res = await this.getPaginated<unknown>(
      '/tickets',
      { page, page_size: SUPPORT_PAGE_SIZE },
      options
    );
    // Go encodes an empty slice as null
    const wires = parseResponse(ticketListWireSchema, res.data ?? [], 'GET /support/tickets');
    return { data: wires.map(toSupportTicket), pagination: res.pagination };
  }

  /** GET /api/v1/support/tickets/:id */
  async getTicket(id: string, options?: RequestOptions): Promise<SupportTicket> {
    const raw = await this.get<unknown>(ticketPath(id), options);
    return toSupportTicket(parseResponse(ticketWireSchema, raw, 'GET /support/tickets/:id'));
  }

  /** POST /api/v1/support/tickets; returns the new ticket's id */
  async createTicket(ticket: NewSupportTicket): Promise<string> {
    const raw = await this.post<unknown>('/tickets', {
      category: ticket.category,
      subject: ticket.subject,
      body: ticket.body,
      ...(ticket.reference ? { reference: ticket.reference } : {})
    });
    return parseResponse(createdTicketWireSchema, raw, 'POST /support/tickets').id;
  }

  /** POST /api/v1/support/tickets/:id/messages; reopens an answered ticket */
  async reply(id: string, body: string): Promise<void> {
    await this.post<unknown>(`${ticketPath(id)}/messages`, { body });
  }

  /** POST /api/v1/support/tickets/:id/close */
  async closeTicket(id: string): Promise<void> {
    await this.post<unknown>(`${ticketPath(id)}/close`, {});
  }
}

export const supportService = new SupportService();
