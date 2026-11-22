import { toast } from 'sonner';
import { BLOCKCHAIN_EXPLORERS } from '@/config/constants';

export const appToast = {
  success: (title: string, description?: string) => toast.success(title, { description }),

  error: (title: string, description?: string) => toast.error(title, { description }),

  warning: (title: string, description?: string) => toast.warning(title, { description }),

  info: (title: string, description?: string) => toast.info(title, { description }),

  copy: (text: string, label = 'mã') =>
    toast.success(`Đã sao chép ${label}`, {
      description: text,
      duration: 2500
    }),

  tx: (hash: string, chain: 'bsc' | 'ethereum' | 'arbitrum' | 'polygon' = 'bsc') => {
    const explorerMap = {
      bsc: BLOCKCHAIN_EXPLORERS.BSC,
      ethereum: BLOCKCHAIN_EXPLORERS.ETHEREUM,
      arbitrum: BLOCKCHAIN_EXPLORERS.ARBITRUM,
      polygon: BLOCKCHAIN_EXPLORERS.POLYGON
    };

    const explorerUrl = (explorerMap[chain] ?? BLOCKCHAIN_EXPLORERS.BSC)(hash);
    const truncated = `${hash.slice(0, 6)}...${hash.slice(-4)}`;

    return toast.success('Giao dịch đã được phát đi', {
      description: `TxHash: ${truncated}`,
      action: {
        label: 'Xem Explorer ↗',
        onClick: () => window.open(explorerUrl, '_blank', 'noopener,noreferrer')
      }
    });
  },

  promise: toast.promise
};
