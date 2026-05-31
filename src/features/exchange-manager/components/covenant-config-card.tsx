'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';

interface SlotConfig {
  slotNumber: number;
  volumeRequired: string;
  profitShare: number; // percentage
}

interface CovenantConfigCardProps {
  selectedNodeId: string;
  selectedNodeLabel: string;
}

export function CovenantConfigCard({ selectedNodeId, selectedNodeLabel }: CovenantConfigCardProps) {
  const [slots, setSlots] = useState<SlotConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Dynamic initial mock load based on selected agent to feel realistic
  useEffect(() => {
    if (selectedNodeId === 'F1-X') {
      setSlots([
        { slotNumber: 1, volumeRequired: 'Vol > 0', profitShare: 45 },
        { slotNumber: 2, volumeRequired: 'Vol > 100K', profitShare: 40 },
        { slotNumber: 3, volumeRequired: 'Vol > 500K', profitShare: 35 }
      ]);
    } else if (selectedNodeId === 'F1-Y') {
      setSlots([
        { slotNumber: 1, volumeRequired: 'Vol > 0', profitShare: 40 },
        { slotNumber: 2, volumeRequired: 'Vol > 200K', profitShare: 35 }
      ]);
    } else {
      setSlots([{ slotNumber: 1, volumeRequired: 'Vol > 0', profitShare: 35 }]);
    }
  }, [selectedNodeId]);

  const handleAdjustShare = (slotNumber: number, amount: number) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.slotNumber === slotNumber) {
          const nextShare = Math.min(100, Math.max(0, slot.profitShare + amount));
          return { ...slot, profitShare: nextShare };
        }
        return slot;
      })
    );
  };

  const handleVolumeChange = (slotNumber: number, value: string) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.slotNumber === slotNumber) {
          return { ...slot, volumeRequired: value };
        }
        return slot;
      })
    );
  };

  const handleAddSlot = () => {
    if (slots.length >= 6) {
      toast.warning('Tối đa cấu hình 6 Slots giao kèo!');
      return;
    }

    setSlots((prev) => {
      const nextNum = prev.length + 1;
      const lastVol = prev[prev.length - 1]?.volumeRequired || 'Vol > 0';
      // Auto increment volume hint based on last slot
      let nextVol = 'Vol > 1M';
      if (lastVol.includes('500K')) nextVol = 'Vol > 1M';
      else if (lastVol.includes('200K')) nextVol = 'Vol > 500K';
      else if (lastVol.includes('100K')) nextVol = 'Vol > 200K';
      else if (lastVol.includes('0')) nextVol = 'Vol > 100K';

      return [
        ...prev,
        {
          slotNumber: nextNum,
          volumeRequired: nextVol,
          profitShare: Math.max(5, (prev[prev.length - 1]?.profitShare || 35) - 5)
        }
      ];
    });
    toast.success('Đã thêm một slot giao kèo mới!');
  };

  const handleDeleteSlot = (slotNumber: number) => {
    if (slots.length <= 1) {
      toast.error('Phải giữ lại tối thiểu 1 Slot cấu hình!');
      return;
    }

    setSlots((prev) =>
      prev
        .filter((slot) => slot.slotNumber !== slotNumber)
        .map((slot, index) => ({ ...slot, slotNumber: index + 1 }))
    );
    toast.success('Đã xóa slot giao kèo!');
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success(`Đã lưu giao ước lợi nhuận mới cho ${selectedNodeLabel} thành công!`);
    }, 1200);
  };

  return (
    <Card className='bg-card/40 border border-primary/20 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden w-full animate-in fade-in duration-300'>
      <div className='absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2' />

      <CardHeader className='pb-4 border-b border-border/40'>
        <div className='flex items-center gap-2'>
          <div className='size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0'>
            <Icons.settings className='size-4' />
          </div>
          <div>
            <CardTitle className='text-sm font-black text-foreground'>Giao Ước Lợi Nhuận</CardTitle>
            <CardDescription className='text-[10px] text-muted-foreground mt-0.5'>
              Cấu hình % chia sẻ cho {selectedNodeLabel}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className='pt-4 space-y-4'>
        {/* Dynamic list of slots */}
        <div className='space-y-2.5 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar'>
          {slots.map((slot) => (
            <div
              key={slot.slotNumber}
              className='flex items-center justify-between gap-3 p-2.5 rounded-xl bg-muted/20 border border-border/50 hover:bg-muted/30 transition-all duration-200 group'
            >
              <div className='flex items-center gap-2 flex-1 min-w-0'>
                <span className='size-5 rounded-md bg-muted flex items-center justify-center text-[10px] font-black text-muted-foreground shrink-0'>
                  S{slot.slotNumber}
                </span>
                <input
                  type='text'
                  value={slot.volumeRequired}
                  onChange={(e) => handleVolumeChange(slot.slotNumber, e.target.value)}
                  className='bg-transparent border-none text-[11px] font-bold text-foreground font-mono w-24 focus:outline-none focus:ring-1 focus:ring-primary/30 rounded px-1'
                />
              </div>

              {/* Adjust Share Percent */}
              <div className='flex items-center gap-1.5 shrink-0'>
                <Button
                  variant='outline'
                  size='icon'
                  onClick={() => handleAdjustShare(slot.slotNumber, -1)}
                  className='size-6 rounded-md bg-background/50 border-border/60 hover:bg-background/80 text-foreground transition-all'
                >
                  <Icons.minus className='size-3' />
                </Button>

                <span className='text-xs font-black font-mono text-primary w-9 text-center'>
                  {slot.profitShare}%
                </span>

                <Button
                  variant='outline'
                  size='icon'
                  onClick={() => handleAdjustShare(slot.slotNumber, 1)}
                  className='size-6 rounded-md bg-background/50 border-border/60 hover:bg-background/80 text-foreground transition-all'
                >
                  <Icons.add className='size-3' />
                </Button>

                {/* Trash delete slot */}
                <Button
                  variant='ghost'
                  size='icon'
                  onClick={() => handleDeleteSlot(slot.slotNumber)}
                  className='size-6 rounded-md text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100'
                >
                  <Icons.trash className='size-3' />
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Action Controls */}
        <div className='flex items-center gap-2 pt-2 border-t border-border/40'>
          <Button
            variant='outline'
            size='sm'
            onClick={handleAddSlot}
            className='flex-1 h-9 rounded-xl bg-background/50 border-border/60 hover:bg-background text-foreground font-bold text-xs gap-1.5'
          >
            <Icons.add className='size-3.5 text-primary' />
            Thêm Slot
          </Button>

          <Button
            size='sm'
            onClick={handleSave}
            disabled={isSaving}
            className='flex-1 h-9 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-xs gap-1.5'
          >
            {isSaving ? (
              <Icons.spinner className='size-3.5 animate-spin' />
            ) : (
              <Icons.check className='size-3.5' />
            )}
            Lưu Giao Ước
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
