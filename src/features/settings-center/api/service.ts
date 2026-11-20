import type { SettingsCenterData } from './types';
import { getSettingsMock } from '../data/mock';
import type { ViewPersona } from '@/lib/view-persona';

export class SettingsCenterService {
  async getSettings(persona: ViewPersona): Promise<SettingsCenterData> {
    return getSettingsMock(persona);
  }
}

export const settingsCenterService = new SettingsCenterService();
