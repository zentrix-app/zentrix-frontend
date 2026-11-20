import type { F1HomeOverview, F2HomeOverview, F2UnlinkedHomeOverview, HomeOverview } from './types';
import { homeOverviewMock } from '../data/mock';
import { homeOverviewF1Mock } from '../data/mock-f1';
import { homeOverviewF2Mock, homeOverviewF2UnlinkedMock } from '../data/mock-f2';

export class HomeService {
  async getOverviewF0(): Promise<HomeOverview> {
    return homeOverviewMock;
  }

  async getOverviewF1(): Promise<F1HomeOverview> {
    return homeOverviewF1Mock;
  }

  async getOverviewF2(): Promise<F2HomeOverview> {
    return homeOverviewF2Mock;
  }

  async getOverviewF2Unlinked(): Promise<F2UnlinkedHomeOverview> {
    return homeOverviewF2UnlinkedMock;
  }
}

export const homeService = new HomeService();
