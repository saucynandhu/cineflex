import { expect, it } from 'vitest';
import { installHelp, isNativeApp } from './install';

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';

it('explains how to install in each browser', () => {
  expect(installHelp(`${MAC} Version/18.0 Safari/605.1.15`)).toContain('Add to Dock');
  expect(installHelp(`${MAC} Version/18.0 Safari/605.1.15`, 5)).toContain('Home Screen');
  expect(installHelp('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1')).toContain('Home Screen');
  expect(installHelp('Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36')).toContain('Install app');
  expect(installHelp(`${MAC} Chrome/140.0 Safari/537.36`)).toContain('Chrome or Edge');
});

it('recognises the Mac and Android apps', () => {
  expect(isNativeApp(`${MAC} Version/18.0 Safari/605.1.15 CineflexApp/1.0.0`)).toBe(true);
  expect(isNativeApp(`${MAC} Version/18.0 Safari/605.1.15`)).toBe(false);
});
