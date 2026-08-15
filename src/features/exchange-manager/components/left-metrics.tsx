'use client';

import { memo, useMemo, useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';

import { Icons } from '@/components/icons';
import { Card } from '@/components/ui/card';
import { brokerService } from '@/lib/services';

interface LeftMetricsProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  selectedExchangeId: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
}

const NODE_USER_INFO: Record<
  string,
  { name: string; email: string; tier: string; referralCode: string }
> = {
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

export const LeftMetrics = memo(function LeftMetrics({
  tier,
  selectedNodeId,
  selectedNodeLabel,
  selectedExchangeId,
  onSelectNode,
  referralCode
}: LeftMetricsProps) {
  const brokerSlug = selectedExchangeId || null;
  const { data, isLoading } = useQuery({
    queryKey: ['brokers', 'metrics', brokerSlug, selectedNodeId, 'day'],
    queryFn: () => brokerService.getMetrics(brokerSlug, selectedNodeId, 'day'),
    enabled: !!brokerSlug
  });

  const { data: treeData } = useQuery({
    queryKey: ['brokers', 'tree', brokerSlug],
    queryFn: () => brokerService.getTree(brokerSlug),
    enabled: !!brokerSlug
  });

  const [profitShare, setProfitShare] = useState(40);
  const [isSavingShare, setIsSavingShare] = useState(false);

  const formatCurrency = (val?: number) => {
    if (val === undefined) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  const activeNodeId = selectedNodeId || (tier === 'F0' ? 'F0' : tier === 'F1' ? 'F1' : 'F2');

  // Dynamic initial mock load based on selected agent to feel realistic
  useEffect(() => {
    if (activeNodeId === 'F1-X') {
      setProfitShare(45);
    } else if (activeNodeId === 'F1-Y') {
      setProfitShare(40);
    } else if (activeNodeId === 'F1-Z') {
      setProfitShare(35);
    } else {
      setProfitShare(35);
    }
  }, [activeNodeId]);

  const userInfo = useMemo(() => {
    const defaultInfo = NODE_USER_INFO[activeNodeId] || {
      name:
        selectedNodeLabel ||
        (tier === 'F0' ? 'Tổng Đại Lý F0' : tier === 'F1' ? 'Đại Lý F1' : 'Cá nhân F2'),
      email: tier === 'F1' ? 'user1234@gmail.com' : 'partner@zentrix.com',
      tier: tier,
      referralCode: 'ZENTRIX88'
    };

    if (!selectedNodeId && referralCode) {
      return { ...defaultInfo, referralCode };
    }
    return defaultInfo;
  }, [activeNodeId, selectedNodeLabel, tier, referralCode, selectedNodeId]);

  const descendantMembers = useMemo(() => {
    if (!treeData?.nodes) return [];

    if (activeNodeId === 'F0') {
      // Under F0, both F1 and F2 are descendants
      return treeData.nodes.filter((n) => n.id !== 'F0');
    } else if (activeNodeId.startsWith('F1')) {
      // Under an F1 node, only F2s with parentId === F1 node are descendants
      return treeData.nodes.filter((n) => n.parentId === activeNodeId);
    } else {
      // F2 has no descendants
      return [];
    }
  }, [treeData, activeNodeId]);

  const memberCount = useMemo(() => {
    if (!treeData?.nodes) return { f1: 0, f2: 0 };

    if (activeNodeId === 'F0') {
      const f1 = treeData.nodes.filter((n) => n.type === 'F1').length;
      const f2 = treeData.nodes.filter((n) => n.type === 'F2').length;
      return { f1, f2 };
    } else if (activeNodeId.startsWith('F1')) {
      const f2 = treeData.nodes.filter(
        (n) => n.parentId === activeNodeId && n.type === 'F2'
      ).length;
      return { f1: 0, f2 };
    } else {
      return { f1: 0, f2: 0 };
    }
  }, [treeData, activeNodeId]);

  if (isLoading) {
    return (
      <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 relative overflow-hidden animate-pulse'>
        <div className='space-y-2 relative z-10'>
          <div className='h-3 w-32 bg-muted/40 rounded animate-pulse' />
          <div className='h-6 w-56 bg-muted/30 rounded animate-pulse' />
          <div className='h-4 w-40 bg-muted/20 rounded animate-pulse' />
        </div>
        <div className='border-t border-border/10 my-5 relative z-10' />
        <div className='grid grid-cols-2 gap-4 relative z-10'>
          <div className='space-y-2'>
            <div className='h-3 w-28 bg-muted/30 rounded animate-pulse' />
            <div className='h-6 w-32 bg-muted/20 rounded animate-pulse' />
          </div>
          <div className='space-y-2'>
            <div className='h-3 w-28 bg-muted/30 rounded animate-pulse' />
            <div className='h-6 w-32 bg-muted/20 rounded animate-pulse' />
          </div>
        </div>
        <div className='h-12 w-full bg-muted/25 rounded-xl mt-6 animate-pulse' />
      </Card>
    );
  }

  const stats = data?.stats;

  return (
    <div className='w-full animate-in fade-in duration-300 select-none'>
      <Card className='relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 p-6 shadow-xl backdrop-blur-md group'>
        {/* Subtle dashboard backdrop icon matching other panels */}
        <div className='absolute top-0 right-0 p-6 opacity-5 group-hover:scale-105 transition-all duration-500 pointer-events-none z-0'>
          <Icons.dashboard className='size-24 rotate-12 text-primary' />
        </div>

        {/* User Info Header */}
        <div className='space-y-1.5 select-text relative z-10 flex items-start justify-between'>
          <div className='space-y-1 min-w-0 flex-1 pr-4'>
            <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-widest block'>
              TỔNG QUAN TUYẾN ĐẦU {userInfo.tier}
            </span>
            <h2 className='text-xl sm:text-2xl font-black text-foreground tracking-tight truncate'>
              {userInfo.name} ({userInfo.tier})
            </h2>
            <span className='text-xs text-muted-foreground/80 font-mono block mt-0.5 truncate'>
              {userInfo.email}
            </span>
          </div>
        </div>

        {/* Referral Code Badge with Copy button */}
        {userInfo.referralCode && (
          <div className='flex items-center justify-between shrink-0'>
            <span>UUID:</span>
            <button
              type='button'
              onClick={() => {
                navigator.clipboard.writeText(userInfo.referralCode);
                toast.success('Đã copy mã giới thiệu!');
              }}
              className='flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/20 text-primary cursor-pointer active:scale-95 transition-all shadow-sm'
              title='Click để copy mã giới thiệu'
            >
              <span className='font-mono font-black text-xs uppercase tracking-wider leading-none'>
                {userInfo.referralCode}
              </span>
              <Icons.copy className='size-3 shrink-0' />
            </button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className='grid grid-cols-2 gap-4 relative z-10'>
          {/* Volume Column */}
          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              DOANH SỐ GIAO DỊCH
            </span>
            <span className='text-[9px] text-muted-foreground/45 uppercase font-bold tracking-widest block leading-none'>
              (VOLUME)
            </span>
            <h3 className='text-xl sm:text-2xl font-black font-mono text-foreground mt-2 tracking-tight'>
              {formatCurrency(stats?.volume)}
            </h3>
          </div>

          {/* Profit Column */}
          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              LỢI NHUẬN THỰC TẾ
            </span>
            {/* Spacer to perfectly align values vertically */}
            <div className='h-[10px]' />
            <h3 className='text-xl sm:text-2xl font-black font-mono text-primary mt-2 tracking-tight'>
              {formatCurrency(stats?.rebate)}
            </h3>
          </div>
        </div>

        {/* Profit Share Configuration Row (Only for F0 viewing F1 agent) */}
        {tier === 'F0' && activeNodeId.startsWith('F1') && (
          <div className='mt-5 pt-4 border-t border-border/10 space-y-2 relative z-10 animate-in fade-in slide-in-from-top-1 duration-200'>
            <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-wider block'>
              Thiết lập Tỷ lệ Chiết khấu (F1)
            </span>
            <div className='flex items-center justify-between p-2 rounded-xl bg-muted/10 border border-border/30 hover:bg-muted/15 transition-all duration-200'>
              <span className='text-xs font-bold text-foreground font-sans'>
                Lợi nhuận chia sẻ:
              </span>

              <div className='flex items-center gap-2'>
                {/* Minus Button */}
                <button
                  type='button'
                  onClick={() => setProfitShare((prev) => Math.max(0, prev - 1))}
                  className='size-7 rounded-lg bg-background border border-border/60 hover:bg-muted text-foreground flex items-center justify-center transition-all'
                >
                  <Icons.minus className='size-3.5' />
                </button>

                {/* Percentage Display */}
                <div className='flex items-center justify-center font-mono font-black text-xs text-primary w-10'>
                  {profitShare}%
                </div>

                {/* Plus Button */}
                <button
                  type='button'
                  onClick={() => setProfitShare((prev) => Math.min(100, prev + 1))}
                  className='size-7 rounded-lg bg-background border border-border/60 hover:bg-muted text-foreground flex items-center justify-center transition-all'
                >
                  <Icons.add className='size-3.5' />
                </button>

                {/* Save Button */}
                <button
                  type='button'
                  onClick={() => {
                    setIsSavingShare(true);
                    setTimeout(() => {
                      setIsSavingShare(false);
                      toast.success(
                        `Đã cập nhật tỷ lệ chiết khấu của ${userInfo.name} thành ${profitShare}%!`
                      );
                    }, 800);
                  }}
                  disabled={isSavingShare}
                  className='h-7 px-2.5 ml-1.5 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-bold text-[10px] flex items-center justify-center gap-1 transition-all shrink-0'
                >
                  {isSavingShare ? (
                    <Icons.spinner className='size-3 animate-spin' />
                  ) : (
                    <Icons.check className='size-3' />
                  )}
                  Lưu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Descendants Count Box & Member List */}
        {userInfo.tier !== 'F2' && descendantMembers.length > 0 && (
          <div className='mt-6 space-y-3 relative z-10 animate-in fade-in slide-in-from-top-1.5 duration-200'>
            <div className='flex items-center justify-between px-0.5'>
              <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-wider block'>
                Số thành viên nhánh dưới:
              </span>
              <span className='text-[13px] text-primary font-black font-sans bg-primary/10 px-2 py-0.5 rounded border border-primary/25 shadow-sm leading-none shrink-0'>
                {memberCount.f1 > 0 && `${memberCount.f1} F1`}
                {memberCount.f1 > 0 && memberCount.f2 > 0 && ' • '}
                {memberCount.f2 > 0 && `${memberCount.f2} F2`}
              </span>
            </div>

            <div className='space-y-1.5 max-h-[220px] overflow-y-auto pr-1 scroll-smooth custom-scrollbar'>
              {descendantMembers.map((member) => {
                const info = NODE_USER_INFO[member.id] || {
                  name: member.label,
                  email: 'partner@zentrix.com',
                  tier: member.type
                };
                const isSelected = activeNodeId === member.id;

                return (
                  <button
                    type='button'
                    key={member.id}
                    onClick={() => {
                      // Call onSelectNode if defined to update system selection
                      onSelectNode?.(
                        member.id,
                        member.id.startsWith('F1')
                          ? `Đại lý F1-${member.id.split('-')[1] || 'Cục bộ'}`
                          : `Trader F2-${member.id.split('-')[1] || 'Cục bộ'}`
                      );
                    }}
                    className={`w-full text-left flex items-center justify-between p-2.5 rounded-xl border text-xs transition-all duration-200 cursor-pointer select-none ${
                      isSelected
                        ? 'bg-primary/10 border-primary/40 shadow-sm text-foreground ring-1 ring-primary/20'
                        : 'bg-muted/10 border-border/30 hover:bg-muted/20 hover:border-border/50 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {/* Left: Avatar & Info */}
                    <div className='flex items-center gap-2.5 min-w-0'>
                      <div
                        className={`size-7.5 rounded-lg font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm ${
                          member.type === 'F1'
                            ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {info.name.charAt(0)}
                      </div>
                      <div className='flex flex-col min-w-0'>
                        <span
                          className={`font-bold truncate text-[11px] leading-tight ${isSelected ? 'text-foreground font-black' : ''}`}
                        >
                          {info.name}
                        </span>
                        <span className='text-[9px] text-muted-foreground/60 font-mono leading-none mt-0.5'>
                          {info.email}
                        </span>
                      </div>
                    </div>

                    {/* Right: Badge & Volume */}
                    <div className='flex flex-col items-end shrink-0 pl-2'>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider uppercase leading-none ${
                          member.type === 'F1'
                            ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/10'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                        }`}
                      >
                        {member.type}
                      </span>
                      <span className='text-[10px] font-bold font-mono text-foreground mt-1 leading-none'>
                        {formatCurrency(member.volume)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
});
