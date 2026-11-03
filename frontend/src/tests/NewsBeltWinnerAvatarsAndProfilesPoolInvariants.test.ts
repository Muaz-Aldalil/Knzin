import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatWinnerName,
  WINNER_NAME_FORMAT_OPTIONS,
  DEFAULT_VIRTUAL_WINNER_PROFILES,
} from '../lib/winnerNameFormat';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  FORBIDDEN_FILE_EXTENSIONS,
  validateLocalImageFile,
  validateLocalImageContentAsync,
} from '../lib/api/media';

const srcRoot = path.resolve(__dirname, '..');

describe('Feature 040: News Belt Mobile Touch-Hold Parity, Winner Profile Avatars & Non-Real Winner Profiles Pool', () => {
  it('1. Enforces Desktop Hover + Mobile Touch-Hold Parity on ActivityTicker and LatestThreeWinnersRow (US1)', () => {
    const tickerSrc = fs.readFileSync(
      path.join(srcRoot, 'components/layout/ActivityTicker.tsx'),
      'utf8'
    );
    const winnersRowSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/LatestThreeWinnersRow.tsx'),
      'utf8'
    );
    const globalsCss = fs.readFileSync(
      path.join(srcRoot, 'app/globals.css'),
      'utf8'
    );

    // ActivityTicker must manage isPaused via mouse + touch-hold events
    assert.ok(
      tickerSrc.includes('onMouseEnter={() => setIsPaused(true)}') &&
        tickerSrc.includes('onMouseLeave={() => setIsPaused(false)}') &&
        tickerSrc.includes('onTouchStart={() => setIsPaused(true)}') &&
        tickerSrc.includes('onTouchEnd={() => setIsPaused(false)}') &&
        tickerSrc.includes('onTouchCancel={() => setIsPaused(false)}') &&
        tickerSrc.includes("animationPlayState: isPaused ? 'paused' : 'running'"),
      'ActivityTicker must pause on mouse enter / touch start and immediately resume on mouse leave / touch end / touch cancel'
    );

    // LatestThreeWinnersRow must also manage isPaused via mouse + touch-hold events
    assert.ok(
      winnersRowSrc.includes('onMouseEnter={() => setIsPaused(true)}') &&
        winnersRowSrc.includes('onMouseLeave={() => setIsPaused(false)}') &&
        winnersRowSrc.includes('onTouchStart={() => setIsPaused(true)}') &&
        winnersRowSrc.includes('onTouchEnd={() => setIsPaused(false)}') &&
        winnersRowSrc.includes('onTouchCancel={() => setIsPaused(false)}') &&
        winnersRowSrc.includes("animationPlayState: isPaused ? 'paused' : 'running'"),
      'LatestThreeWinnersRow must pause on mouse enter / touch start and immediately resume on mouse leave / touch end / touch cancel'
    );

    // globals.css must scope :hover pause to devices with true hover pointers and avoid sticky :focus pause
    assert.ok(
      globalsCss.includes('@media (hover: hover) and (pointer: fine)') &&
        globalsCss.includes('.animate-marquee[data-paused="true"]') &&
        !globalsCss.includes('.animate-marquee:focus,'),
      'globals.css must scope :hover to (hover: hover) and (pointer: fine) and remove sticky :focus pause on mobile taps'
    );
  });

  it('2. Validates all genuine image extensions (including SVG, PNG, WEBP, AVIF, HEIC) and blocks non-image/malware files (.md, .php, .exe, XSS SVG) (US2)', async () => {
    for (const ext of ['svg', 'png', 'jpg', 'jpeg', 'jfif', 'webp', 'gif', 'avif', 'bmp', 'ico', 'tif', 'tiff', 'heic', 'heif']) {
      assert.ok(
        ALLOWED_IMAGE_EXTENSIONS.has(ext),
        `Extension .${ext} must be in ALLOWED_IMAGE_EXTENSIONS`
      );
    }

    for (const badExt of ['md', 'markdown', 'php', 'exe', 'js', 'html', 'zip']) {
      assert.ok(
        FORBIDDEN_FILE_EXTENSIONS.has(badExt),
        `Extension .${badExt} must be in FORBIDDEN_FILE_EXTENSIONS`
      );
    }

    // Clean SVG file passes both sync and async content validation
    const cleanSvgFile = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>'],
      'avatar.svg',
      { type: 'image/svg+xml' }
    );
    assert.equal(validateLocalImageFile(cleanSvgFile, false).valid, true);
    assert.equal((await validateLocalImageContentAsync(cleanSvgFile, false)).valid, true);

    // Reject .md files
    const mdFile = new File(['# Not an image'], 'readme.md', { type: 'text/markdown' });
    const mdCheck = validateLocalImageFile(mdFile, false);
    assert.equal(mdCheck.valid, false, '.md files must be rejected by validateLocalImageFile');

    // Reject double-extension files (.php.png)
    const doubleExtFile = new File(['fake'], 'shell.php.png', { type: 'image/png' });
    const doubleExtCheck = validateLocalImageFile(doubleExtFile, false);
    assert.equal(doubleExtCheck.valid, false, 'Double-extension .php.png files must be rejected');

    // Reject XSS SVG content
    const xssSvgFile = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
      'evil.svg',
      { type: 'image/svg+xml' }
    );
    const xssResult = await validateLocalImageContentAsync(xssSvgFile, false);
    assert.equal(xssResult.valid, false, 'SVG containing <script> must be rejected by validateLocalImageContentAsync');
  });

  it('3. Formats winner names across all 5 configurable modes in Arabic and English with live examples (US3)', () => {
    assert.equal(WINNER_NAME_FORMAT_OPTIONS.length, 5);
    assert.ok(DEFAULT_VIRTUAL_WINNER_PROFILES.length >= 6);

    // Arabic formatting checks
    const arName = 'أحمد محمد علي';
    assert.equal(formatWinnerName(arName, 'first_and_starred_rest'), 'أحمد م*** ع***');
    assert.equal(formatWinnerName(arName, 'first_and_starred_last'), 'أحمد ع***');
    assert.equal(formatWinnerName(arName, 'first_only'), 'أحمد');
    assert.equal(formatWinnerName(arName, 'first_and_initials'), 'أحمد م. ع.');
    assert.equal(formatWinnerName(arName, 'exact'), 'أحمد محمد علي');

    // English formatting checks
    const enName = 'Ahmed Mohammed Ali';
    assert.equal(formatWinnerName(enName, 'first_and_starred_rest'), 'Ahmed M*** A***');
    assert.equal(formatWinnerName(enName, 'first_and_starred_last'), 'Ahmed A***');
    assert.equal(formatWinnerName(enName, 'first_only'), 'Ahmed');
    assert.equal(formatWinnerName(enName, 'first_and_initials'), 'Ahmed M. A.');
    assert.equal(formatWinnerName(enName, 'exact'), 'Ahmed Mohammed Ali');
  });

  it('4. Renders Winner Avatar Upload & Non-Real Winner Profiles Pool in both Draw Winner Selection and Hall of Fame Admin, plus public avatars in DrawsArena (US2 & US3)', () => {
    const winnerFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/WinnerMetadataForm.tsx'),
      'utf8'
    );
    const hallOfFameAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/draws/hall-of-fame/page.tsx'),
      'utf8'
    );
    const drawsArenaSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawsArena.tsx'),
      'utf8'
    );

    assert.ok(
      winnerFormSrc.includes('data-testid="upload-winner-avatar-input"') &&
        winnerFormSrc.includes('data-testid="select-virtual-winner-profile"') &&
        winnerFormSrc.includes('data-testid="random-virtual-winner-btn"') &&
        winnerFormSrc.includes('WinnerNameFormatSelector'),
      'WinnerMetadataForm must include avatar upload, non-real winner profile selector, and reusable WinnerNameFormatSelector'
    );

    assert.ok(
      hallOfFameAdminSrc.includes('data-testid="non-real-winner-profiles-studio"') &&
        hallOfFameAdminSrc.includes('handleUploadAvatarHelper') &&
        hallOfFameAdminSrc.includes('WINNER_NAME_FORMAT_OPTIONS'),
      'Hall of Fame admin page must include the Non-Real Winner Profiles Pool & Name Formatting Studio and avatar upload inputs'
    );

    assert.ok(
      drawsArenaSrc.includes('WinnerAvatar') &&
        drawsArenaSrc.includes('hall-of-fame-winner-avatar-'),
      'DrawsArena #hall-of-fame must render reusable circular WinnerAvatar badges with initial-letter fallback'
    );
  });
});
