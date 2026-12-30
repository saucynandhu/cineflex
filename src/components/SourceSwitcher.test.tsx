import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SourceSwitcher from './SourceSwitcher';

describe('SourceSwitcher', () => {
  it('renders all sources from the SOURCES list', () => {
    render(
      <SourceSwitcher activeSource="vidsrc_me" onSourceChange={vi.fn()} />
    );

    const select = screen.getByLabelText('Video source');
    expect(select).toBeInTheDocument();

    // Should have 6 options (vidsrc_me, vidking, vidsrc_cc, vidfast, twoembed, superembed)
    expect(select.querySelectorAll('option')).toHaveLength(6);
  });

  it('displays the correct active source', () => {
    render(
      <SourceSwitcher activeSource="vidking" onSourceChange={vi.fn()} />
    );

    const select = screen.getByLabelText('Video source') as HTMLSelectElement;
    expect(select.value).toBe('vidking');
  });

  it('calls onSourceChange when a different source is selected', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SourceSwitcher activeSource="vidsrc_me" onSourceChange={handleChange} />
    );

    const select = screen.getByLabelText('Video source');
    await user.selectOptions(select, 'vidking');

    expect(handleChange).toHaveBeenCalledWith('vidking');
  });
});
