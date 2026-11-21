export interface NodeUserInfo {
  name: string;
  email: string;
  tier: string;
  referralCode: string;
}

export const NODE_USER_INFO: Record<string, NodeUserInfo> = {
  F0: {
    name: 'Nguyễn Văn Thắng',
    email: 'vanthang23032001@gmail.com',
    tier: 'F0',
    referralCode: 'THANGF0'
  },
  'F1-X': {
    name: 'Trần Thị Mai',
    email: 'maitran@gmail.com',
    tier: 'F1',
    referralCode: 'MAIF1X'
  },
  'F1-Y': {
    name: 'Lê Văn Hoàng',
    email: 'hoangle@gmail.com',
    tier: 'F1',
    referralCode: 'HOANGF1Y'
  },
  'F1-Z': {
    name: 'Phạm Minh Tuấn',
    email: 'tuanpham@gmail.com',
    tier: 'F1',
    referralCode: 'TUANF1Z'
  },
  F1: {
    name: 'Đại lý F1 (Bạn)',
    email: 'f1user@zentrix.com',
    tier: 'F1',
    referralCode: 'MYF1CODE'
  },
  'F2-A': {
    name: 'Hoàng Văn An',
    email: 'anhoang@gmail.com',
    tier: 'F2',
    referralCode: 'ANF2A'
  },
  'F2-B': {
    name: 'Vũ Thị Bình',
    email: 'binhvu@gmail.com',
    tier: 'F2',
    referralCode: 'BINHF2B'
  },
  'F2-C': {
    name: 'Đặng Quốc Cường',
    email: 'cuongdang@gmail.com',
    tier: 'F2',
    referralCode: 'CUONGF2C'
  },
  'F2-D': {
    name: 'Bùi Thị Dung',
    email: 'dungbui@gmail.com',
    tier: 'F2',
    referralCode: 'DUNGF2D'
  },
  'F2-E': {
    name: 'Đỗ Minh Em',
    email: 'emdo@gmail.com',
    tier: 'F2',
    referralCode: 'EMF2E'
  },
  'F2-F': {
    name: 'Nông Văn Phúc',
    email: 'phucnong@gmail.com',
    tier: 'F2',
    referralCode: 'PHUCF2F'
  },
  'F2-G': {
    name: 'Trịnh Thị Giáp',
    email: 'giaptrinh@gmail.com',
    tier: 'F2',
    referralCode: 'GIAPF2G'
  },
  'F2-H': {
    name: 'Hồ Văn Hùng',
    email: 'hungho@gmail.com',
    tier: 'F2',
    referralCode: 'HUNGF2H'
  }
};
