import { PageShell } from '../components/content/Blocks';
import PackPlanner from '../components/PackPlanner';

export default function PackCalculator() {
  return (
    <PageShell
      title="Cashew Pack Calculator | How Much Cashew Do I Need? | The Original"
      description="Tell us how many people are eating and for how long. We work out the cashew packs your home needs, ready to add to your cart."
    >
      <PackPlanner />
    </PageShell>
  );
}
