import { ArcadeHubDashboard } from '@/components/ArcadeHubDashboard';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Math Arcade | Grade 6 Mathematics | Skillizee Arcade',
  description: '13 interactive Grade 6 Mathematics 3D classroom duels.',
};

export default function MathArcadePage() {
  return <ArcadeHubDashboard initialSubject="math" />;
}
