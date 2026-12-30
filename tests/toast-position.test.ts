import type { Window as HappyWindow } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  installApiFeedback,
  type ApiFeedbackController,
  type ApiFeedbackToastPosition
} from '../src/index';

const { happyDOM } = window as unknown as HappyWindow;
const originalWidth = window.innerWidth;
const originalFetch = window.fetch;
let controller: ApiFeedbackController | undefined;

afterEach(() => {
  controller?.uninstall();
  window.fetch = originalFetch;
  happyDOM.setViewport({ width: originalWidth });
});

function getRoot() {
  return document.querySelector('api-feedback-root')!.shadowRoot!;
}

async function showToast(toastPosition?: ApiFeedbackToastPosition) {
  controller?.uninstall();
  window.fetch = vi.fn(async () => new Response(null, { status: 500 }));
  controller = installApiFeedback({
    appId: 'order-center',
    toastPosition,
    shouldShowFeedback: ({ response }) => response?.status === 500
  });
  await window.fetch('/api/order/list');
  const toast = getRoot().querySelector<HTMLElement>('.af-toast')!;
  await vi.waitFor(() => expect(toast.classList.contains('is-visible')).toBe(true));
  return getComputedStyle(toast);
}

describe('toastPosition', () => {
  it.each([[1024, '24px'], [520, '12px']] as const)(
    'keeps the centered default at %ipx, including after reinstalling',
    async (width, top) => {
      happyDOM.setViewport({ width });
      await showToast({ bottom: 36, right: 24 });
      const style = await showToast();
      expect(style.top).toBe(top);
      expect(style.left).toBe('50%');
      expect(style.transform).toContain('translate(-50%, 0)');
    }
  );

  it('only changes the top distance when no horizontal edge is supplied', async () => {
    const style = await showToast({ top: 80 });
    expect(style.top).toBe('80px');
    expect(style.left).toBe('50%');
    expect(style.transform).toContain('translate(-50%, 0)');
  });

  it('supports bottom center and zero distance', async () => {
    const style = await showToast({ bottom: 0 });
    expect(style.top).toBe('auto');
    expect(style.bottom).toBe('0px');
    expect(style.left).toBe('50%');
    expect(style.transform).toContain('translate(-50%, 0)');
  });

  it('keeps a custom top and right on small screens without the centering translation', async () => {
    happyDOM.setViewport({ width: 375 });
    const style = await showToast({ top: 80, right: 24 });
    expect(style.top).toBe('80px');
    expect(style.left).toBe('auto');
    expect(style.right).toBe('24px');
    expect(style.transform).not.toContain('-50%');
  });

  it('anchors to the bottom left without shifting half a toast offscreen', async () => {
    const style = await showToast({ bottom: 36, left: 0 });
    expect(style.top).toBe('auto');
    expect(style.bottom).toBe('36px');
    expect(style.left).toBe('0px');
    expect(style.transform).not.toContain('-50%');
  });

  it('keeps the responsive top distance for a horizontal offset alone', async () => {
    happyDOM.setViewport({ width: 375 });
    const style = await showToast({ left: 15.5 });
    expect(style.top).toBe('12px');
    expect(style.left).toBe('15.5px');
  });

  it('prefers top and left when both edges of an axis are set', async () => {
    const style = await showToast({ top: 0, bottom: 48, left: 12, right: 18 });
    expect(style.top).toBe('0px');
    expect(style.left).toBe('12px');
    expect(style.bottom).not.toBe('48px');
    expect(style.right).not.toBe('18px');
  });

  it('ignores invalid offsets per edge', async () => {
    const style = await showToast({ top: -1, bottom: 32, left: NaN, right: Infinity });
    expect(style.bottom).toBe('32px');
    expect(style.left).toBe('50%');
    expect(style.transform).toContain('translate(-50%, 0)');
  });

  it('keeps the toast onscreen and restores the requested distance when space permits', async () => {
    await showToast({ top: 9999, right: 280 });
    const toast = getRoot().querySelector<HTMLElement>('.af-toast')!;
    vi.spyOn(toast, 'offsetWidth', 'get').mockReturnValue(210);
    vi.spyOn(toast, 'offsetHeight', 'get').mockReturnValue(42);
    happyDOM.setViewport({ width: 375 });
    window.dispatchEvent(new Event('resize'));
    expect(toast.style.right).toBe('165px');
    expect(toast.style.top).toBe(`${window.innerHeight - 42}px`);

    happyDOM.setViewport({ width: 1024 });
    window.dispatchEvent(new Event('resize'));
    expect(toast.style.right).toBe('280px');
    controller!.uninstall();
    happyDOM.setViewport({ width: 375 });
    window.dispatchEvent(new Event('resize'));
    expect(toast.style.right).toBe('280px');
  });

  it.each([
    { position: { bottom: 24, right: 24 }, edge: 'bottom', raised: 76, normal: 24 },
    { position: { top: 9999, left: 570 }, edge: 'top', raised: window.innerHeight - 118, normal: window.innerHeight - 42 }
  ] as const)('keeps the draft and avoids the minimized button for $edge positioning', async ({ position, edge, raised, normal }) => {
    await showToast(position);
    const root = getRoot();
    const toast = root.querySelector<HTMLElement>('.af-toast')!;
    const button = root.querySelector<HTMLElement>('.af-minimized')!;
    const field = root.querySelector('textarea')!;
    toast.querySelector<HTMLButtonElement>('.af-toast__action')!.click();
    field.value = '草稿';
    root.querySelector<HTMLButtonElement>('.af-minimize')!.click();
    expect(button.hidden).toBe(false);

    const buttonTop = window.innerHeight - 68;
    vi.spyOn(toast, 'offsetHeight', 'get').mockReturnValue(42);
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(600, buttonTop, 180, 44));
    const bounds = vi.spyOn(toast, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(570, buttonTop, 210, 42));
    await window.fetch('/api/another-error');
    await vi.waitFor(() => expect(toast.style[edge]).toBe(`${raised}px`));
    expect(button.hidden).toBe(false);

    bounds.mockReturnValue(new DOMRect(12, buttonTop, 210, 42));
    window.dispatchEvent(new Event('resize'));
    expect(toast.style[edge]).toBe(`${normal}px`);
    toast.querySelector<HTMLButtonElement>('.af-toast__action')!.click();
    expect(field.value).toBe('草稿');
    expect(root.querySelector('.af-drawer.is-open')).not.toBeNull();
  });
});
