import type { ApiFeedbackToastPosition } from '../types';

function distance(value?: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function createToastPositioner(
  toast: HTMLElement,
  minimizedButton: HTMLElement,
  position?: ApiFeedbackToastPosition
): (() => void) | undefined {
  if (!position) return;

  const left = distance(position.left);
  const top = distance(position.top);
  const x = left ?? distance(position.right);
  const y = top ?? distance(position.bottom);
  if (x === undefined && y === undefined) return;

  const horizontal = left !== undefined ? 'left' : 'right';
  const vertical = top !== undefined ? 'top' : 'bottom';
  if (x !== undefined) {
    toast.classList.add('is-aligned');
    if (horizontal === 'right') toast.style.left = 'auto';
  }
  if (y !== undefined && vertical === 'bottom') toast.classList.add('is-bottom');

  return () => {
    if (!toast.classList.contains('is-visible')) return;

    // 每次从原配置计算，窗口重新放大后即可恢复指定边距。
    const { documentElement } = toast.ownerDocument;
    const width = documentElement.clientWidth || window.innerWidth;
    const height = documentElement.clientHeight || window.innerHeight;
    if (x !== undefined) {
      const maxX = Math.max(0, width - toast.offsetWidth);
      toast.style[horizontal] = `${Math.min(x, maxX)}px`;
    }
    if (y === undefined) return;

    // 提示条与最小化按钮水平相交时，在按钮上方保留 8px 间距。
    let minBottom = 0;
    if (!minimizedButton.hidden) {
      const button = minimizedButton.getBoundingClientRect();
      const rect = toast.getBoundingClientRect();
      if (rect.right > button.left && rect.left < button.right) {
        minBottom = height - button.top + 8;
      }
    }
    const maxBottom = Math.max(0, height - toast.offsetHeight);
    const maxTop = Math.max(0, maxBottom - minBottom);
    const offset = vertical === 'bottom' ? Math.min(maxBottom, Math.max(y, minBottom)) : Math.min(y, maxTop);
    toast.style[vertical] = `${offset}px`;
  };
}
