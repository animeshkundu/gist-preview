import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { toast } from 'sonner';
import { GistPreview } from '@/components/GistPreview';
import type { GistData } from '@/types';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => (
      <div {...props}>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/components/PreviewFrame', () => ({
  PreviewFrame: () => <div data-testid="preview-frame" />,
}));

vi.mock('@/components/FileSelector', () => ({
  FileSelector: () => <div data-testid="file-selector" />,
}));

vi.mock('@/components/ViewportToggle', () => ({
  ViewportToggle: () => <div data-testid="viewport-toggle" />,
}));

const indexContent = '<!DOCTYPE html><html><body>Hello</body></html>';
const stylesContent = 'body { color: red; }';

const createGist = (includeStyles = false): GistData => ({
  id: 'gist123',
  description: 'Test gist',
  public: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  files: {
    'index.html': {
      filename: 'index.html',
      type: 'text/html',
      language: 'HTML',
      raw_url: 'https://example.com/index.html',
      size: indexContent.length,
      content: indexContent,
    },
    ...(includeStyles
      ? {
          'styles.css': {
            filename: 'styles.css',
            type: 'text/css',
            language: 'CSS',
            raw_url: 'https://example.com/styles.css',
            size: stylesContent.length,
            content: stylesContent,
          },
        }
      : {}),
  },
  owner: { login: 'testuser', avatar_url: 'https://example.com/avatar.png' },
  html_url: 'https://gist.github.com/testuser/gist123',
});

describe('GistPreview per-file copy acceptance', () => {
  const onSelectFile = vi.fn();
  const onBack = vi.fn();
  const writeText = vi.mocked(navigator.clipboard.writeText);

  beforeEach(() => {
    vi.clearAllMocks();
    writeText.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('copies a single file raw content and resets its Copied confirmation', async () => {
    vi.useFakeTimers();

    render(
      <GistPreview
        gist={createGist()}
        selectedFile="index.html"
        onSelectFile={onSelectFile}
        onBack={onBack}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy file contents' }));
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith(indexContent);
    expect(screen.getByRole('button', { name: 'Copied file contents' })).toBeInTheDocument();
    expect(screen.getByText('Copied')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('button', { name: 'Copy file contents' })).toBeInTheDocument();
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });

  it('copies the raw content of the currently selected file', async () => {
    const gist = createGist(true);
    const { rerender } = render(
      <GistPreview
        gist={gist}
        selectedFile="index.html"
        onSelectFile={onSelectFile}
        onBack={onBack}
      />
    );

    rerender(
      <GistPreview
        gist={gist}
        selectedFile="styles.css"
        onSelectFile={onSelectFile}
        onBack={onBack}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy file contents' }));
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith(stylesContent);
  });

  it('disables copying when no file is selected', () => {
    render(
      <GistPreview
        gist={createGist()}
        selectedFile={null}
        onSelectFile={onSelectFile}
        onBack={onBack}
      />
    );

    expect(screen.getByRole('button', { name: 'Copy file contents' })).toBeDisabled();
  });

  it('reports clipboard rejection without showing a Copied confirmation', async () => {
    writeText.mockRejectedValueOnce(
      new DOMException('Clipboard access denied', 'NotAllowedError')
    );

    render(
      <GistPreview
        gist={createGist()}
        selectedFile="index.html"
        onSelectFile={onSelectFile}
        onBack={onBack}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy file contents' }));
      await Promise.resolve();
    });

    expect(toast.error).toHaveBeenCalledWith('Unable to copy file contents');
    expect(screen.getByRole('button', { name: 'Copy file contents' })).toBeInTheDocument();
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });
});
