const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ASSETS_DIR = path.join(__dirname, 'assets');

if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR);
}

const sendPath = `<path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /><path d="M22 2L11 13" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`;

const iconSvg = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="212" y1="212" x2="812" y2="812" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#4f46e5" />
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="#ffffff" />
  <rect x="212" y="212" width="600" height="600" rx="140" fill="url(#bgGrad)" />
  <!-- Send icon centered: scale 14, size = 14*24 = 336. Offset = 512 - 168 = 344 -->
  <!-- Actually Send icon is slightly off-center visually. Let's adjust offset to make it look centered -->
  <g transform="translate(334, 344) scale(14)">
    ${sendPath}
  </g>
</svg>
`;

const foregroundSvg = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="212" y1="212" x2="812" y2="812" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#4f46e5" />
    </linearGradient>
  </defs>
  <rect x="212" y="212" width="600" height="600" rx="140" fill="url(#bgGrad)" />
  <g transform="translate(334, 344) scale(14)">
    ${sendPath}
  </g>
</svg>
`;

const backgroundSvg = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="#ffffff" />
</svg>
`;

const splashSvg = `
<svg width="2732" height="2732" viewBox="0 0 2732 2732" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="2732" height="2732" fill="#ffffff" />
  <defs>
    <linearGradient id="bgGrad" x1="1066" y1="966" x2="1666" y2="1566" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#4f46e5" />
    </linearGradient>
  </defs>
  <!-- Center a 600x600 logo in a 2732x2732 canvas, shifted up by 100px -->
  <rect x="1066" y="966" width="600" height="600" rx="140" fill="url(#bgGrad)" />
  <g transform="translate(1188, 1098) scale(14)">
    ${sendPath}
  </g>
  <text x="1366" y="1740" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="110" fill="#0f172a" text-anchor="middle">AutoApply AI</text>
  <text x="1366" y="1860" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="55" fill="#64748b" text-anchor="middle">Find. Apply. Faster.</text>
</svg>
`;

async function generate() {
  await sharp(Buffer.from(iconSvg)).png().toFile(path.join(ASSETS_DIR, 'icon-only.png'));
  console.log('Created icon-only.png');
  
  await sharp(Buffer.from(foregroundSvg)).png().toFile(path.join(ASSETS_DIR, 'icon-foreground.png'));
  console.log('Created icon-foreground.png');
  
  await sharp(Buffer.from(backgroundSvg)).png().toFile(path.join(ASSETS_DIR, 'icon-background.png'));
  console.log('Created icon-background.png');
  
  await sharp(Buffer.from(splashSvg)).png().toFile(path.join(ASSETS_DIR, 'splash.png'));
  console.log('Created splash.png');
  
  // also create splash-dark.png just in case
  const splashDarkSvg = splashSvg.replace('fill="#ffffff"', 'fill="#0f172a"'); // dark mode slate-900 background
  await sharp(Buffer.from(splashDarkSvg)).png().toFile(path.join(ASSETS_DIR, 'splash-dark.png'));
  console.log('Created splash-dark.png');
}

generate().catch(console.error);
