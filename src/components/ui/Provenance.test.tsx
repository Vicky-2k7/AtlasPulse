import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Metric } from '@/components/ui/Provenance';

describe('Metric', () => {
  it('shows text values and keeps missing or non-finite values empty', () => {
    const { rerender } = render(<Metric label="Condition" value="Overcast" />);

    expect(screen.getByText('Overcast')).toBeInTheDocument();

    rerender(<Metric label="Temperature" value={Number.NaN} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
