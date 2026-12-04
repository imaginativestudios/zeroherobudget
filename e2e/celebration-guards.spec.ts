import { test, expect } from '@playwright/test';

test('achievements wait for debts and seed old unlocks without celebrating', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ path);

    // Read each dependency's URL out of a module that actually imports it,
    // rather than deriving one from the other. Vite rewrites bare specifiers to
    // its pre-bundled deps and appends a cache-busting hash; under Vite 5 every
    // dep shared one hash, so turning the react-dom URL into the react URL by
    // string replacement happened to work. Vite 8 gives each dep its own hash,
    // so that surgery produced a URL that 404s:
    //   "Failed to fetch dynamically imported module: .../react.js?v=5a96a6a7"
    const resolveDep = async (modulePath: string, pattern: RegExp) => {
      const source = await fetch(modulePath).then((response) => response.text());
      const match = source.match(pattern);
      if (!match) throw new Error(`could not resolve a dep URL from ${modulePath}`);
      return match[1];
    };
    const reactDomPath = await resolveDep(
      '/src/main.tsx',
      /from "([^"]*react-dom_client[^"]*)"/,
    );
    // useAchievements imports React hooks, so its transformed source carries the
    // dev server's own specifier for React. It is also the module under test
    // here. That specifier is currently "/@oj-deps/react__oj_named.mjs?v=...";
    // the double underscore keeps it distinct from the react-dom specifier.
    const reactPath = await resolveDep(
      '/src/hooks/useAchievements.ts',
      /from "([^"]*\/react__[^"]*)"/,
    );
    const reactModule = await load(reactPath);
    const React = reactModule.default ?? reactModule;
    const reactDomModule = await load(reactDomPath);
    const ReactDOM = reactDomModule.default ?? reactDomModule;
    const { useAchievements } = await load('/src/hooks/useAchievements.ts');
    const { DEMO_USER_ID } = await load('/src/lib/demoDataLoader.ts');
    const key = (name: string) => `${DEMO_USER_ID}_${name}`;
    localStorage.clear();
    localStorage.setItem(key('initial-debt-total'), '1000');
    localStorage.setItem(key('unlocked-achievements'), '["quarter-mark"]');
    function Consumer({ ready, debt }: { ready: boolean; debt: number }) {
      useAchievements({ totalDebt: debt, debtsPaidOff: 0, totalDebts: 1 }, ready);
      return null;
    }
    const root = ReactDOM.createRoot(document.createElement('div'));
    root.render(React.createElement(Consumer, { ready: false, debt: 0 }));
    await new Promise(resolve => setTimeout(resolve, 100));
    const whileLoading = localStorage.getItem(key('celebrated-achievements'));
    root.render(React.createElement(Consumer, { ready: true, debt: 700 }));
    await new Promise(resolve => setTimeout(resolve, 100));
    root.render(React.createElement(Consumer, { ready: true, debt: 1000 }));
    await new Promise(resolve => setTimeout(resolve, 100));
    root.unmount();
    return { whileLoading, celebrated: localStorage.getItem(key('celebrated-achievements')), sounds: localStorage.getItem(key('celebration-sounds')) };
  });
  expect(result.whileLoading).toBeNull();
  expect(result.celebrated).toBe('["quarter-mark"]');
  expect(result.sounds).toBeNull();
});

test('celebration sound helpers stay silent by default and honor the account setting', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ path);
    const { supabase } = await load('/src/integrations/supabase/client.ts');
    const { soundEffects, playAchievementUnlockSound } = await load('/src/lib/soundEffects.ts');
    const original = supabase.auth.getSession;
    supabase.auth.getSession = async () => ({ data: { session: { user: { id: 'sound-test-user' } } }, error: null });
    let tones = 0;
    const originalAudio = window.AudioContext;
    window.AudioContext = class {
      constructor() { tones++; }
    } as any;
    localStorage.removeItem('sound-test-user_celebration-sounds');
    playAchievementUnlockSound('epic');
    soundEffects.moatMilestone();
    await new Promise(resolve => setTimeout(resolve, 400));
    const off = tones;
    localStorage.setItem('sound-test-user_celebration-sounds', 'true');
    soundEffects.achievementBasic();
    await new Promise(resolve => setTimeout(resolve, 100));
    const on = tones;
    window.AudioContext = originalAudio;
    supabase.auth.getSession = original;
    return { off, on };
  });
  expect(result.off).toBe(0);
  expect(result.on).toBeGreaterThan(0);
});

test('confetti colors resolve from the app semantic color tokens', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { confettiColors } = await import(/* @vite-ignore */ '/src/lib/celebrate.ts');

    // Independent HSL to hex conversion, so the module's own math is being
    // checked against a second implementation rather than against itself.
    const hexFromToken = (token: string) => {
      const [h, s, l] = getComputedStyle(document.documentElement)
        .getPropertyValue(token)
        .trim()
        .split(/\s+/)
        .map((part) => parseFloat(part));
      const sat = s / 100;
      const light = l / 100;
      const channel = (n: number) => {
        const k = (n + h / 30) % 12;
        const a = sat * Math.min(light, 1 - light);
        return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      };
      const toHex = (v: number) =>
        Math.round(255 * v).toString(16).padStart(2, '0');
      return `#${toHex(channel(0))}${toHex(channel(8))}${toHex(channel(4))}`;
    };

    const palette = confettiColors(['--accent-light', '--accent', '--primary', '--primary-light']);
    return {
      palette,
      expected: ['--accent-light', '--accent', '--primary', '--primary-light'].map(hexFromToken),
      unknownType: typeof confettiColors(['--not-a-real-token']),
      mixedLength: confettiColors(['--not-a-real-token', '--accent'])?.length,
    };
  });

  expect(result.palette).toEqual(result.expected);
  expect(result.palette).toHaveLength(4);
  result.palette?.forEach((color) => expect(color).toMatch(/^#[0-9a-f]{6}$/));
  // An unresolvable token leaves the palette to the library's own defaults
  // instead of handing canvas-confetti an empty color list.
  expect(result.unknownType).toBe('undefined');
  expect(result.mixedLength).toBe(1);
});
