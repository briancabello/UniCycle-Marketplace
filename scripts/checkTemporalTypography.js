import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viewsRoot = path.join(root, 'views');
const baseCssPath = path.join(root, 'public/css/base.css');
const violations = [];

const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(entryPath) : [entryPath];
});

const lineNumberAt = (source, index) => source.slice(0, index).split('\n').length;
const viewFiles = walk(viewsRoot).filter((file) => file.endsWith('.ejs'));

for (const file of viewFiles) {
    const source = fs.readFileSync(file, 'utf8');
    const relativeFile = path.relative(root, file);
    const neutralizedEjs = source.replace(/<%[\s\S]*?%>/g, 'EJS');

    for (const match of neutralizedEjs.matchAll(/<time\b[^>]*>/gi)) {
        if (!/\bdatetime\s*=/.test(match[0])) {
            violations.push(`${relativeFile}:${lineNumberAt(neutralizedEjs, match.index)} semantic <time> is missing datetime`);
        }
    }

    const withoutTemporalElements = source
        .replace(/<time\b[\s\S]*?<\/time>/gi, '')
        .replace(/<([a-z][\w-]*)\b[^>]*class="[^"]*\buc-temporal(?:-meta|-group)?\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/\b(?:aria-label|title|data-[\w-]+|value)="[^"]*"/gi, '');
    const unwrappedTemporalOutput = /<%=\s*[^%]*(?:timeAgo\s*\(|format[A-Za-z]*(?:Date|Time)\s*\(|formatCaseActivity\s*\(|renderWeekLabel\s*\(|toLocale(?:Date|Time)String\s*\(|\b(?:memberSince|lastLogin|readTime|rangeLabel)\b)[^%]*%>/g;

    for (const match of withoutTemporalElements.matchAll(unwrappedTemporalOutput)) {
        violations.push(`${relativeFile}:${lineNumberAt(withoutTemporalElements, match.index)} temporal output must use <time> or a uc-temporal utility`);
    }

    if (/rangeLabel\.toUpperCase\s*\(/.test(source)) {
        violations.push(`${relativeFile}: Seller Activity date ranges must remain sentence case`);
    }
}

const baseCss = fs.readFileSync(baseCssPath, 'utf8');
for (const selector of ['time', '.uc-temporal', '.uc-temporal-meta', '.uc-temporal-group']) {
    if (!baseCss.includes(selector)) {
        violations.push(`public/css/base.css: missing temporal primitive ${selector}`);
    }
}

if (violations.length) {
    console.error('Temporal typography check failed:\n');
    violations.forEach((violation) => console.error(`- ${violation}`));
    process.exit(1);
}

console.log(`Temporal typography check passed (${viewFiles.length} EJS templates scanned).`);
