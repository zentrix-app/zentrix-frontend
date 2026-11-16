import { z } from 'zod';

export const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
export const MIN_WITHDRAWAL_AMOUNT = 10;

export const payoutWalletSchema = z.object({
  address: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập địa chỉ ví')
    .regex(
      EVM_ADDRESS_REGEX,
      'Địa chỉ ví EVM không hợp lệ (cần bắt đầu bằng 0x và đúng 40 ký tự hex)'
    ),
  isDefault: z.boolean().default(false)
});

export type PayoutWalletFormValues = z.infer<typeof payoutWalletSchema>;

export const withdrawalSchema = z.object({
  amount: z
    .number({ message: 'Vui lòng nhập số tiền hợp lệ' })
    .min(MIN_WITHDRAWAL_AMOUNT, `Số tiền rút tối thiểu là $${MIN_WITHDRAWAL_AMOUNT}.00`),
  payoutWalletId: z.string().min(1, 'Vui lòng chọn ví nhận tiền')
});

export type WithdrawalFormValues = z.infer<typeof withdrawalSchema>;
