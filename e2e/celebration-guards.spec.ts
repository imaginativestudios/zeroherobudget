import { test, expect } from '@playwright/test';

test('achievements wait for debts and seed old unlocks without celebrating', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ path);

    // Resolve a dependency by what it exports, not by what its URL looks like.
    // The dev server's specifier for React has already changed twice:
    //   /node_modules/.vite/deps/react.js?v=<hash>   standard Vite, and CI
    //   /@oj-deps/react__oj_named.mjs?v=<hash>       the sandbox dev server
    // Each time a pattern was hardcoded here it broke in the other place --
    // first on Vite 8, then on CI. Importing each candidate and asking whether
    // it exports what we need cannot drift, because it never looks at the URL.
    //
    // Only non-/src/ specifiers are tried: those are dependencies. Importing
    // the app's own modules could run initialisation we do not want here, and
    // app vs dependency is a structural distinction rather than a guess at the
    // bundler's naming.
    const loadByExport = async (
      modulePath: string,
      hasExport: (module: Record<string, unknown>) => boolean,
      wanted: string,
    ) => {
      const source = await fetch(modulePath).then((response) => response.text());
      const specifiers = [...source.matchAll(/from "([^"]+)"/g)]
        .map((match) => match[1])
        .filter((specifier) => !specifier.startsWith('/src/'));
      for (const specifier of specifiers) {
        try {
          const module = await load(specifier);
          const candidate = (module.default ?? module) as Record<string, unknown>;
          if (candidate && hasExport(candidate)) return candidate;
        } catch {
          // Not importable from here; try the next specifier.
        }
      }
      throw new Error(
        `no module exporting ${wanted} among: ${specifiers.join(', ') || '(none)'}`,
      );
    };

    const React = await loadByExport(
      '/src/hooks/useAchievements.ts',
      (module) => typeof module.createElement === 'function',
      'createElement',
    );
    const ReactDOM = await loadByExport(
      '/src/main.tsx',
      (module) => typeof module.createRoot === 'function',
      'createRoot',
    );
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
