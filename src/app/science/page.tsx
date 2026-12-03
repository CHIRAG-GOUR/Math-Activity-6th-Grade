import { ArcadeHubDashboard } from '@/components/ArcadeHubDashboard';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Science Arcade | Grade 6 Science | Skillizee Arcade',
  description: '10 interactive Grade 6 Science arcade machines across Biology, Chemistry & Physics.',
};

export default function ScienceArcadePage() {
  return <ArcadeHubDashboard initialSubject="science" />;
}
