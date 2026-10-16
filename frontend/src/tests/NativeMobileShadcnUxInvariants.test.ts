import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');

function readFrontendFile(relPath: string): string {
  return fs.readFileSync(path.join(frontendRoot, relPath), 'utf8');
}

describe('Feature 019 — Native Mobile-App UX & shadcn/ui Ecosystem Invariants', () => {
  it('1. components.json and .agy/mcp.json configure RTL shadcn/ui CLI, multi-registries (@shadcnstudio, @shadcnspace, @acme), and MCP client', () => {
    const componentsJson = JSON.parse(readFrontendFile('components.json'));
    const mcpJson = JSON.parse(readFrontendFile('.agy/mcp.json'));

    assert.equal(componentsJson.rtl, true, 'components.json must have rtl: true');
    assert.equal(componentsJson.tsx, true, 'components.json must have tsx: true');
    assert.ok(componentsJson.registries['@shadcnstudio'], 'Must include @shadcnstudio registry');
    assert.ok(componentsJson.registries['@shadcnspace'], 'Must include @shadcnspace registry');
    assert.ok(componentsJson.registries['@acme'], 'Must include @acme registry');
    assert.ok(mcpJson.mcpServers?.shadcn, '.agy/mcp.json must configure shadcn MCP server');
  });

  it('2. Vaul Drawer & ResponsiveModal primitives provide top grabber handle, safe-area inset padding, and mobile/desktop switching', () => {
    const drawerSrc = readFrontendFile('src/components/ui/drawer.tsx');
    const responsiveModalSrc = readFrontendFile('src/components/ui/responsive-modal.tsx');
    const mediaQuerySrc = readFrontendFile('src/hooks/use-media-query.ts');

    assert.ok(drawerSrc.includes('vaul'), 'drawer.tsx must wrap vaul');
    assert.ok(drawerSrc.includes('data-vaul-handle'), 'drawer.tsx must render top grabber handle');
    assert.ok(
      drawerSrc.includes('env(safe-area-inset-bottom)'),
      'drawer.tsx must respect iOS/Android safe-area-inset-bottom'
    );
    assert.ok(
      responsiveModalSrc.includes("useMediaQuery('(min-width: 768px)')"),
      'ResponsiveModal must switch at 768px breakpoint'
    );
    assert.ok(mediaQuerySrc.includes('matchMedia'), 'useMediaQuery must use window.matchMedia');
  });

  it('3. HowItWorksModal, PayoutRequestModal, WhatsAppFallbackDialog, and TicketLedgerDrawer upgrade to mobile bottom-sheet Drawers (< 768px)', () => {
    const howItWorks = readFrontendFile('src/components/layout/HowItWorksModal.tsx');
    const payoutModal = readFrontendFile('src/components/affiliate/PayoutRequestModal.tsx');
    const whatsappDialog = readFrontendFile('src/components/layout/WhatsAppFallbackDialog.tsx');
    const ticketDrawer = readFrontendFile('src/components/layout/TicketLedgerDrawer.tsx');

    assert.ok(howItWorks.includes('ResponsiveModal'), 'HowItWorksModal must use ResponsiveModal');
    assert.ok(payoutModal.includes('ResponsiveModal'), 'PayoutRequestModal must use ResponsiveModal');
    assert.ok(whatsappDialog.includes('ResponsiveModal'), 'WhatsAppFallbackDialog must use ResponsiveModal');
    assert.ok(ticketDrawer.includes('DrawerContent'), 'TicketLedgerDrawer must render DrawerContent on mobile');
    assert.ok(ticketDrawer.includes('SheetContent'), 'TicketLedgerDrawer must preserve SheetContent on desktop');
  });

  it('4. Login page uses native 6-slot InputOTP with numeric keypad and one-time-code autocomplete, and layout mounts Sonner Toaster', () => {
    const loginPage = readFrontendFile('src/app/[locale]/auth/login/page.tsx');
    const inputOtpSrc = readFrontendFile('src/components/ui/input-otp.tsx');
    const sonnerSrc = readFrontendFile('src/components/ui/sonner.tsx');
    const layoutSrc = readFrontendFile('src/app/[locale]/layout.tsx');

    assert.ok(loginPage.includes('<InputOTP'), 'LoginPage must render InputOTP component');
    assert.ok(loginPage.includes('InputOTPSlot index={5}'), 'LoginPage must render 6 OTP slots (0..5)');
    assert.ok(loginPage.includes('autoComplete="one-time-code"'), 'LoginPage OTP must enable 1-tap SMS/Email autofill');
    assert.ok(inputOtpSrc.includes('input-otp'), 'input-otp.tsx must wrap input-otp package');
    assert.ok(sonnerSrc.includes('position="top-center"'), 'sonner.tsx must default to top-center mobile drop banner');
    assert.ok(layoutSrc.includes('<Toaster'), 'LocaleLayout must mount Sonner Toaster');
  });

  it('5. Global CSS, HeaderHUD, and DrawsArena enforce native mobile touch physics and horizontal swipe-snap draw cards', () => {
    const globalsCss = readFrontendFile('src/app/globals.css');
    const headerHud = readFrontendFile('src/components/layout/HeaderHUD.tsx');
    const drawsArena = readFrontendFile('src/components/draws/DrawsArena.tsx');

    assert.ok(
      globalsCss.includes('-webkit-tap-highlight-color: transparent'),
      'globals.css must remove blue web tap flash'
    );
    assert.ok(
      globalsCss.includes('touch-action: manipulation'),
      'globals.css must enable fast tap manipulation'
    );
    assert.ok(
      globalsCss.includes('overscroll-behavior-y: contain'),
      'globals.css must contain vertical rubber-band overscroll'
    );
    assert.ok(
      headerHud.includes('active:scale-[0.95]'),
      'HeaderHUD mobile bottom tabs must have tactile press-scale feedback'
    );
    assert.ok(
      drawsArena.includes('snap-x snap-mandatory'),
      'DrawsArena active draw cards must use horizontal swipe-snap on mobile'
    );
  });

  it('6. Newly created shadcn/ui primitives strictly obey CSS Logical Properties (zero physical left/right classes)', () => {
    const physicalRegex = /\b(left|right|ml|mr|pl|pr|text-left|text-right)-/;
    const files = [
      'src/components/ui/drawer.tsx',
      'src/components/ui/responsive-modal.tsx',
      'src/components/ui/input-otp.tsx',
      'src/components/ui/sonner.tsx',
    ];

    for (const rel of files) {
      const src = readFrontendFile(rel);
      assert.equal(
        physicalRegex.test(src),
        false,
        `${rel} must not contain physical directional classes`
      );
    }
  });
});
