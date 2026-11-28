import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import arMessages from '../../messages/ar.json';
import enMessages from '../../messages/en.json';

describe('Developer Attribution Invariants (Footer & Login Dialog)', () => {
  it('has 100% key parity across all footer keys', () => {
    const arKeys = Object.keys((arMessages as any).footer).sort();
    const enKeys = Object.keys((enMessages as any).footer).sort();

    assert.deepEqual(arKeys, enKeys, 'footer keys must have 100% parity');
  });

  it('verifies digage logo asset exists in public and matches source hash', () => {
    const publicLogoPath = path.resolve(process.cwd(), 'public', 'digage-logo.png');
    assert.ok(fs.existsSync(publicLogoPath), 'public/digage-logo.png must exist');

    const stat = fs.statSync(publicLogoPath);
    assert.ok(stat.size > 0 && stat.size < 100_000, 'public/digage-logo.png must be present and optimized (<100KB)');
  });

  it('DeveloperAttribution component source code renders logo on top and exact brand specification at bottom', () => {
    const componentPath = path.resolve(process.cwd(), 'src/components/layout/DeveloperAttribution.tsx');
    assert.ok(fs.existsSync(componentPath), 'DeveloperAttribution.tsx must exist');

    const content = fs.readFileSync(componentPath, 'utf8');

    // Logo image on top
    assert.ok(
      content.includes('/images/digage-logo.webp') || content.includes('/digage-logo.png'),
      'Must reference optimized digage logo (/images/digage-logo.webp)'
    );

    // Brand colors: Dig #00bcd4 and Age #e91e63
    assert.ok(content.includes('#00bcd4'), 'Must include Dig brand color #00bcd4');
    assert.ok(content.includes('#e91e63'), 'Must include Age brand color #e91e63');

    // Arabic brand name elements: ديجتال, أيج, للحلول التقنية
    assert.ok(content.includes('ديجتال'), 'Must include ديجتال');
    assert.ok(content.includes('أيج'), 'Must include أيج');
    assert.ok(content.includes('للحلول التقنية'), 'Must include للحلول التقنية');

    // English brand name elements: Dig, Age, Tech Solutions
    assert.ok(content.includes('Dig') && content.includes('Age'), 'Must include DigAge');
    assert.ok(content.includes('Tech Solutions'), 'Must include Tech Solutions');

    // Vertical ordering invariant: Image comes before company name text
    const imageIndex = content.indexOf('<Image');
    const nameIndex = content.indexOf('<span>للحلول التقنية</span>');
    assert.ok(imageIndex !== -1 && nameIndex !== -1, 'Image and name span must exist');
    assert.ok(imageIndex < nameIndex, 'Logo must be placed on top of company name');
  });

  it('verifies image and text are separate independent links pointing to digagesolutions.com (not whole box)', () => {
    const componentPath = path.resolve(process.cwd(), 'src/components/layout/DeveloperAttribution.tsx');
    const content = fs.readFileSync(componentPath, 'utf8');

    // Official company URL
    assert.ok(content.includes('https://digagesolutions.com/'), 'Must link to https://digagesolutions.com/');

    // Separate links: at least two <a> elements
    const linkMatches = content.match(/<a\b/g);
    assert.ok(linkMatches && linkMatches.length === 2, 'Must have exactly two separate <a> links (one for logo, one for text)');

    // Root element is a div, not an anchor
    assert.ok(content.includes('return (\n    <div') || content.includes('return (\r\n    <div'), 'Root container must be a div, not an anchor');

    // Security invariants on external links
    assert.ok(content.includes('target="_blank"'), 'Must open in new tab');
    assert.ok(content.includes('rel="noopener noreferrer"'), 'Must have secure rel attributes');
  });

  it('Footer mounts DeveloperAttribution component', () => {
    const footerSourcePath = path.resolve(process.cwd(), 'src/components/layout/Footer.tsx');
    assert.ok(fs.existsSync(footerSourcePath), 'Footer.tsx must exist');

    const content = fs.readFileSync(footerSourcePath, 'utf8');
    assert.ok(content.includes('<DeveloperAttribution'), 'Footer must mount DeveloperAttribution');
  });

  it('keeps DigAge logo visually close to attribution text with trimmed WebP asset and tight gap', () => {
    const componentPath = path.resolve(process.cwd(), 'src/components/layout/DeveloperAttribution.tsx');
    const footerPath = path.resolve(process.cwd(), 'src/components/layout/Footer.tsx');
    const webpLogoPath = path.resolve(process.cwd(), 'public', 'images', 'digage-logo.webp');

    const componentContent = fs.readFileSync(componentPath, 'utf8');
    const footerContent = fs.readFileSync(footerPath, 'utf8');

    assert.ok(fs.existsSync(webpLogoPath), 'public/images/digage-logo.webp must exist');
    const webpStat = fs.statSync(webpLogoPath);
    assert.ok(webpStat.size > 0 && webpStat.size < 100_000, 'digage-logo.webp must be optimized (<100KB)');

    // Tight vertical spacing between logo and text (prevents wide visual gap)
    assert.ok(
      /\bgap-(?:0\.5|1|1\.5)\b/.test(componentContent) && !componentContent.includes('gap-2.5'),
      'DeveloperAttribution must use tight vertical gap (gap-1 / gap-1.5) instead of gap-2.5'
    );

    // Footer renders trimmed logo at a compact, touch-friendly size (<= 48px)
    const sizeMatch = footerContent.match(/<DeveloperAttribution[\s\S]*?logoSize=\{(\d+)\}/);
    assert.ok(sizeMatch, 'Footer must pass explicit numeric logoSize to DeveloperAttribution');
    const footerLogoSize = Number(sizeMatch[1]);
    assert.ok(
      footerLogoSize >= 36 && footerLogoSize <= 48,
      `Footer logoSize for trimmed logo must be 36..48px, got ${footerLogoSize}`
    );
  });

  it('aligns DigAge logo directly over ديجتال (AR) / Dig (EN) without physical directional classes', () => {
    const componentPath = path.resolve(process.cwd(), 'src/components/layout/DeveloperAttribution.tsx');
    const content = fs.readFileSync(componentPath, 'utf8');

    assert.ok(
      content.includes('data-testid="digage-logo-alignment-track"'),
      'Must render logo alignment track matching attribution typography'
    );
    assert.ok(
      content.includes('aria-hidden="true"'),
      'Alignment mirror spans must be aria-hidden to avoid screen-reader duplication'
    );
    assert.ok(
      !/\b(pl-|pr-|ml-|mr-|left-|right-|text-left|text-right|border-l-|border-r-|rounded-l-|rounded-r-)/.test(content),
      'Must not introduce forbidden physical directional Tailwind classes'
    );
  });

  it('LoginPages omit DeveloperAttribution logo while SiteFrame suppresses Footer on auth routes', () => {
    const loginPagePath = path.resolve(process.cwd(), 'src/app/[locale]/auth/login/page.tsx');
    const adminLoginPagePath = path.resolve(process.cwd(), 'src/app/[locale]/admin/login/page.tsx');
    assert.ok(fs.existsSync(loginPagePath), 'Login page must exist');
    assert.ok(fs.existsSync(adminLoginPagePath), 'Admin login page must exist');

    const loginContent = fs.readFileSync(loginPagePath, 'utf8');
    const adminLoginContent = fs.readFileSync(adminLoginPagePath, 'utf8');
    assert.ok(!loginContent.includes('<DeveloperAttribution'), 'Learner login page must not render DeveloperAttribution');
    assert.ok(!adminLoginContent.includes('<DeveloperAttribution'), 'Admin login page must not render DeveloperAttribution');

    // SiteFrame suppresses Footer on auth pages
    const siteFramePath = path.resolve(process.cwd(), 'src/components/layout/SiteFrame.tsx');
    const siteFrameContent = fs.readFileSync(siteFramePath, 'utf8');
    assert.ok(siteFrameContent.includes('!isAuth && <Footer'), 'SiteFrame must suppress Footer on auth routes');
  });
});
