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

    expect([...select.querySelectorAll('option')].map((option) => option.textContent)).toEqual(['VidFast', 'VidSrc.me', 'SuperEmbed']);
  });

  it('displays the correct active source', () => {
    render(
      <SourceSwitcher activeSource="superembed" onSourceChange={vi.fn()} />
    );

    const select = screen.getByLabelText('Video source') as HTMLSelectElement;
    expect(select.value).toBe('superembed');
  });

  it('calls onSourceChange when a different source is selected', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SourceSwitcher activeSource="vidsrc_me" onSourceChange={handleChange} />
    );

    const select = screen.getByLabelText('Video source');
    await user.selectOptions(select, 'superembed');

    expect(handleChange).toHaveBeenCalledWith('superembed');
  });
});
