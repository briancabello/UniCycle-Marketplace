import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];

const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(entryPath) : [entryPath];
});

const relative = (file) => path.relative(root, file).replaceAll(path.sep, '/');
const lineNumberAt = (source, index) => source.slice(0, index).split('\n').length;
const allowedRadiusValues = new Set([
    'var(--UC-RADIUS-SM)',
    '0',
    '50%',
    'var(--UC-RADIUS-PILL)'
]);

const styleFiles = [
    ...walk(path.join(root, 'public/css')).filter((file) => file.endsWith('.css')),
    ...walk(path.join(root, 'views')).filter((file) => file.endsWith('.ejs'))
];

for (const file of styleFiles) {
    const source = fs.readFileSync(file, 'utf8');

    for (const match of source.matchAll(/border-radius\s*:\s*([^;}]+)/gi)) {
        const value = match[1].replace(/\s*!important\s*$/i, '').trim();
        if (!allowedRadiusValues.has(value)) {
            failures.push(`${relative(file)}:${lineNumberAt(source, match.index)} unsupported border radius "${value}"`);
        }
    }
}

const portalViewRoots = [
    path.join(root, 'views/admin'),
    path.join(root, 'views/student'),
    path.join(root, 'views/categories')
];
const portalViews = portalViewRoots
    .flatMap((directory) => walk(directory))
    .filter((file) => file.endsWith('.ejs'));

for (const file of portalViews) {
    const source = fs.readFileSync(file, 'utf8');

    for (const match of source.matchAll(/<input\b[\s\S]*?>/gi)) {
        const input = match[0];
        const isSearch = /\btype\s*=\s*(["'])search\1/i.test(input)
            || /\b(?:placeholder|aria-label)\s*=\s*(["'])[^"']*search[^"']*\1/i.test(input);
        if (!isSearch) continue;

        const nearbyMarkup = source.slice(Math.max(0, match.index - 900), match.index);
        if (!/\buc-search-control\b/.test(nearbyMarkup) || !/\buc-compact-search\b/.test(nearbyMarkup)) {
            failures.push(`${relative(file)}:${lineNumberAt(source, match.index)} portal search must use uc-search-control and uc-compact-search`);
        }
    }
}

const formsPath = path.join(root, 'public/css/components/forms.css');
const formsSource = fs.readFileSync(formsPath, 'utf8');
for (const selector of ['.uc-search-control', '.uc-compact-search', '.uc-compact-search .form-control']) {
    if (!formsSource.includes(selector)) {
        failures.push(`public/css/components/forms.css is missing ${selector}`);
    }
}

if (failures.length) {
    console.error('UI consistency check failed:\n');
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
}

console.log(`UI consistency check passed (${styleFiles.length} style/template files and ${portalViews.length} portal views scanned).`);
