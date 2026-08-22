import React from 'react';
import PageContainer from '@/components/layout/page-container';
import { OverviewView } from '@/features/overview/components/overview-view';

export default function OverViewLayout({
  pie_stats,
  bar_stats
}: {
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
}) {
  return (
    <PageContainer>
      <OverviewView barStats={bar_stats} pieStats={pie_stats} />
    </PageContainer>
  );
}
