import { afterEach, describe, expect, it } from 'vitest';
import { installApiFeedback, type ApiFeedbackController } from '../src/index';

let feedback: ApiFeedbackController;

function install(themeColor?: string) {
  feedback = installApiFeedback({ appId: 'order-center', themeColor });
  const root = document.querySelector('api-feedback-root')!.shadowRoot!;
  return (selector: string) => getComputedStyle(root.querySelector(selector)!);
}

afterEach(() => {
  feedback?.uninstall();
  document.documentElement.style.removeProperty('--primary-color');
});

describe('themeColor', () => {
  it.each(['#007dff', 'rgb(12, 132, 100)', 'rebeccapurple'])(
    'uses %s for the feedback action and submit button',
    (color) => {
      const style = install(`  ${color}  `);
      expect(style('.af-toast__action').color).toBe(color);
      expect(style('.af-submit').backgroundColor).toBe(color);
      expect(style('.af-submit').borderColor).toBe(color);
    }
  );

  it('starts the drawer gradient at the configured primary color', () => {
    const style = install('#007dff');
    expect(style('.af-drawer__header').backgroundImage).toContain('linear-gradient(135deg, #007dff 0%');
  });

  it.each(['--primary-color', 'var(--primary-color)'])('tracks %s without reopening the feedback form', async (value) => {
    const page = document.documentElement.style;
    page.setProperty('--primary-color', '#ad175a');
    const style = install(value);
    feedback.openFeedback();
    const field = document.querySelector('api-feedback-root')!.shadowRoot!.querySelector('textarea')!;
    field.value = '保留草稿';
    expect(style('.af-submit').backgroundColor).toBe('#ad175a');

    page.setProperty('--primary-color', '#176240');
    await Promise.resolve();
    expect(style('.af-toast__action').color).toBe('#176240');
    expect(style('.af-drawer__header').backgroundImage).toContain('#176240');
    expect(style('.af-submit').backgroundColor).toBe('#176240');
    expect(field.isConnected).toBe(true);
    expect(field.value).toBe('保留草稿');
  });

  it('keeps the default palette when omitted, including after reinstalling', () => {
    document.documentElement.style.setProperty('--primary-color', '#8050bb');
    const themed = install('--primary-color');
    expect(themed('.af-submit').backgroundColor).toBe('#8050bb');
    const style = install();
    expect(style('.af-toast__action').color).toBe('#1769d1');
    expect(style('.af-drawer__header').backgroundImage).toBe('linear-gradient(135deg, #2680eb 0%, #1769d1 100%)');
    expect(style('.af-submit').backgroundColor).toBe('#2680eb');
    expect(style('.af-submit').boxShadow).toBe('0 10px 20px rgba(38, 128, 235, 0.2)');
    expect(style('.af-capture').backgroundColor).toBe('#eaf4ff');
  });

  it.each(['', 'not-a-color', 'red; display: none', 'var(--missing)', '--missing'])('falls back for %j', (value) => {
    const style = install(value);
    expect(style('.af-submit').backgroundColor).toBe('#2680eb');
    expect(style('.af-toast__action').color).toBe('#1769d1');
  });

  it('falls back for an invalid variable and picks up later changes', async () => {
    const page = document.documentElement.style;
    page.setProperty('--primary-color', '12px');
    const style = install('--primary-color');
    expect(style('.af-submit').backgroundColor).toBe('#2680eb');
    page.setProperty('--primary-color', '#16784f');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(style('.af-submit').backgroundColor).toBe('#16784f');
    page.removeProperty('--primary-color');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(style('.af-submit').backgroundColor).toBe('#2680eb');
  });
});
