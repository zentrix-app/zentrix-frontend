export enum WithdrawalStatusEnum {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  PENDING = 'PENDING',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

interface WithdrawalCopy {
  title: (amount: string, asset: string) => string;
  detail: string;
}

// FAILED means the amount went back to Available (user-spec §6)
export const WITHDRAWAL_COPY: Record<WithdrawalStatusEnum, WithdrawalCopy> = {
  [WithdrawalStatusEnum.PENDING_APPROVAL]: {
    title: (a, asset) => `Lệnh rút ${a} ${asset} đang chờ duyệt`,
    detail: 'Tiền đã được giữ, chờ Admin duyệt trước khi gửi'
  },
  [WithdrawalStatusEnum.PENDING]: {
    title: (a, asset) => `Lệnh rút ${a} ${asset} đang xử lý`,
    detail: 'Đang chờ xử lý'
  },
  [WithdrawalStatusEnum.BROADCAST]: {
    title: (a, asset) => `Lệnh rút ${a} ${asset} đang xử lý`,
    detail: 'Đã gửi lên chain, chờ đủ xác nhận'
  },
  [WithdrawalStatusEnum.CONFIRMED]: {
    title: (a, asset) => `Rút ${a} ${asset} thành công`,
    detail: 'Đã giải ngân on-chain'
  },
  [WithdrawalStatusEnum.FAILED]: {
    title: (a, asset) => `Lệnh rút ${a} ${asset} thất bại`,
    detail: 'Tiền đã hoàn lại vào số dư khả dụng'
  },
  [WithdrawalStatusEnum.NEEDS_REVIEW]: {
    title: (a, asset) => `Lệnh rút ${a} ${asset} đang được kiểm tra`,
    detail: 'Chưa rõ kết quả, Admin đang kiểm tra thủ công'
  }
};

export const CANCELED_COPY: WithdrawalCopy = {
  title: (a, asset) => `Bạn đã hủy lệnh rút ${a} ${asset}`,
  detail: 'Tiền đã hoàn lại vào số dư khả dụng'
};
