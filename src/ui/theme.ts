export function bindThemeColor(host: HTMLElement, themeColor?: string): (() => void) | undefined {
  const input = typeof themeColor === 'string' ? themeColor.trim() : '';
  if (!input) return;

  const { ownerDocument } = host;
  const probe = ownerDocument.createElement('span').style;
  const variable = /^var\(\s*(--[\w-]+)\s*\)$/i.exec(input)?.[1] ?? input;

  function isColor(value: string): boolean {
    if (/^(initial|inherit|unset|revert|revert-layer|currentcolor)$/i.test(value)) return false;
    if (/var\(/i.test(value)) return false;
    probe.color = '';
    probe.color = value;
    return !!probe.color;
  }

  function apply(color: string) {
    host.classList.toggle('is-themed', !!color);
    host.style.setProperty('--af-accent', color);
    host.style.setProperty('--af-action', color);
  }

  if (!/^--[\w-]+$/.test(variable)) {
    if (isColor(input)) apply(input);
    return;
  }

  // 颜色变化由 CSS 自动跟随。仅在变量有效性变化时切换整套配色。
  host.style.setProperty('--af-theme-source', `var(${variable})`);
  function sync() {
    const value = getComputedStyle(host).getPropertyValue('--af-theme-source').trim();
    const valid = isColor(value);
    if (valid !== host.classList.contains('is-themed')) {
      apply(valid ? 'var(--af-theme-source)' : '');
    }
  }

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(ownerDocument.documentElement, { attributes: true });
  observer.observe(ownerDocument.body, { attributes: true });
  return () => observer.disconnect();
}
