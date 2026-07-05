const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');

if (!fs.existsSync(distDir)) {
  console.error('[postexport-web] dist/ not found. Run `expo export -p web` first.');
  process.exit(1);
}

function walkFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(fullPath));
    else files.push(fullPath);
  }
  return files;
}

function rewriteFile(filePath, rewrites) {
  const original = fs.readFileSync(filePath, 'utf8');
  let next = original;
  for (const [pattern, replacement] of rewrites) {
    next = next.replace(pattern, replacement);
  }
  if (next !== original) {
    fs.writeFileSync(filePath, next, 'utf8');
    return true;
  }
  return false;
}

// Netlify SPA redirect rules so client-side routing works.
// See: https://docs.netlify.com/routing/redirects/
const redirectsPath = path.join(distDir, '_redirects');
const redirects = '/*    /index.html   200\n';

fs.writeFileSync(redirectsPath, redirects, 'utf8');
console.log('[postexport-web] Wrote dist/_redirects');

// Rewrite absolute URLs to relative so the export works when hosted from a subpath
// (e.g. https://example.com/shiftmate/) or opened from a static file server.
// Expo's web export often emits absolute `/assets/...` and `/_expo/...` URLs.
const indexHtmlPath = path.join(distDir, 'index.html');
if (fs.existsSync(indexHtmlPath)) {
  const changed = rewriteFile(indexHtmlPath, [
    [/href="\/favicon\.ico"/g, 'href="./favicon.ico"'],
    [/src="\/_expo\//g, 'src="./_expo/'],
  ]);
  if (changed) console.log('[postexport-web] Rewrote dist/index.html asset URLs');
}

const jsRoot = path.join(distDir, '_expo', 'static', 'js');
if (fs.existsSync(jsRoot)) {
  const jsFiles = walkFiles(jsRoot).filter((p) => p.endsWith('.js'));
  let changedCount = 0;
  for (const jsFile of jsFiles) {
    const changed = rewriteFile(jsFile, [
      [/(["'])\/assets\//g, '$1./assets/'],
      [/(["'])\/_expo\//g, '$1./_expo/'],
    ]);
    if (changed) changedCount += 1;
  }
  if (changedCount > 0) console.log(`[postexport-web] Rewrote absolute URLs in ${changedCount} JS bundle(s)`);
}



