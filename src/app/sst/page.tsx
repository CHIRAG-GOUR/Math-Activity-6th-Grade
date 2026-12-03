import { ArcadeHubDashboard } from '@/components/ArcadeHubDashboard';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SST Arcade | Grade 6 Social Studies | Skillizee Arcade',
  description: '14 interactive Grade 6 Social Studies (SST) arcade machines across History, Geography, Civics & Economics.',
};

export default function SstArcadePage() {
  return <ArcadeHubDashboard initialSubject="sst" />;
}
