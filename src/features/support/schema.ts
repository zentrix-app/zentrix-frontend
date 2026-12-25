import { z } from 'zod';
import { SupportAuthor, SupportCategory, SupportStatus } from './types';

const messageWireSchema = z.looseObject({
  id: z.string(),
  from: z.enum(SupportAuthor),
  author_name: z.string().nullish(),
  body: z.string(),
  created_at: z.string()
});

export const ticketWireSchema = z.looseObject({
  id: z.string(),
  category: z.enum(SupportCategory).catch(SupportCategory.OTHER),
  subject: z.string(),
  status: z.enum(SupportStatus),
  reference: z.string().nullish(),
  created_at: z.string(),
  updated_at: z.string(),
  // Only the detail route sends them
  messages: z.array(messageWireSchema).nullish()
});

export const ticketListWireSchema = z.array(ticketWireSchema);
export const createdTicketWireSchema = z.looseObject({ id: z.string() });

export type TicketWire = z.infer<typeof ticketWireSchema>;
