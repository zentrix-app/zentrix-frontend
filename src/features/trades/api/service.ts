import type { TradeView } from './types';
import { getMockTrade, DEFAULT_TRADE_TICKET } from '../data/mock';
import type { ViewPersona } from '@/lib/view-persona';

export class TradesService {
  async getTrade(
    ticket: string = DEFAULT_TRADE_TICKET,
    persona: ViewPersona = 'f0'
  ): Promise<TradeView | null> {
    return getMockTrade(ticket, persona);
  }
}

export const tradesService = new TradesService();
