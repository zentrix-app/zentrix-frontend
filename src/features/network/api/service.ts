import type { BranchOverview, NetworkOverview } from './types';
import { networkMock } from '../data/mock';
import { branchMock } from '../data/mock-f1';

export class NetworkService {
  async getNetworkOverview(): Promise<NetworkOverview> {
    return networkMock;
  }

  async getBranchOverview(): Promise<BranchOverview> {
    return branchMock;
  }
}

export const networkService = new NetworkService();
