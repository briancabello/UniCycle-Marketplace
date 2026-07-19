import fs from 'node:fs';
import path from 'node:path';
import * as LucideIcons from 'lucide-static';
import iconLibrary from '../data/iconLibrary.js';
import { renderLucideIcon } from '../src/interfaces/web/view-helpers/lucideIcons.js';

const root = process.cwd();
const failures = [];

const relative = (file) => path.relative(root, file).replaceAll(path.sep, '/');

const walk = (dir) => {
    if (!fs.existsSync(dir)) return [];

    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(fullPath);
        return entry.isFile() ? [fullPath] : [];
    });
};

const lineNumberAt = (source, index) => source.slice(0, index).split('\n').length;

const toLucideExportName = (iconName) => iconName
    .split('-')
    .map((part) => part ? part[0].toUpperCase() + part.slice(1) : '')
    .join('');

const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const dependencies = {
    ...(packageJson.dependencies || {}),
    ...(packageJson.devDependencies || {})
};
const forbiddenIconPackage = /(font.?awesome|material-icons|heroicons|phosphor|react-icons)/i;

for (const dependencyName of Object.keys(dependencies)) {
    if (forbiddenIconPackage.test(dependencyName)) {
        failures.push(`Unapproved icon dependency: ${dependencyName}`);
    }
}

for (const requiredDependency of ['bootstrap-icons', 'lucide-static']) {
    if (!dependencies[requiredDependency]) {
        failures.push(`Missing approved icon dependency: ${requiredDependency}`);
    }
}

const bootstrapCssPath = path.join(root, 'node_modules/bootstrap-icons/font/bootstrap-icons.css');
if (!fs.existsSync(bootstrapCssPath)) {
    failures.push('Installed Bootstrap Icons CSS was not found. Run npm install before this check.');
}

const renderSourceRoots = [
    'views',
    'public/js',
    'src/application',
    'src/interfaces/web/view-models'
];
const renderFiles = renderSourceRoots
    .flatMap((sourceRoot) => walk(path.join(root, sourceRoot)))
    .filter((file) => /\.(ejs|js)$/.test(file));

if (fs.existsSync(bootstrapCssPath)) {
    const bootstrapCss = fs.readFileSync(bootstrapCssPath, 'utf8');

    for (const file of renderFiles) {
        const source = fs.readFileSync(file, 'utf8');
        const names = new Set([...source.matchAll(/\bbi-[a-z0-9-]+\b/g)].map((match) => match[0]));

        for (const iconName of names) {
            if (!bootstrapCss.includes(`.${iconName}::before`)) {
                failures.push(`${relative(file)} references unavailable Bootstrap Icon ${iconName}`);
            }
        }
    }
}

const ejsFiles = walk(path.join(root, 'views')).filter((file) => file.endsWith('.ejs'));
const iconMarkupFiles = [
    ...ejsFiles,
    ...walk(path.join(root, 'public/js')).filter((file) => file.endsWith('.js'))
];

for (const file of iconMarkupFiles) {
    const source = fs.readFileSync(file, 'utf8');

    for (const match of source.matchAll(/<i\b[\s\S]*?<\/i>/g)) {
        const element = match[0];
        if (!/class\s*=\s*(["'])[\s\S]*?\bbi(?:\s|\b)[\s\S]*?\1/.test(element)) continue;

        if (!/aria-hidden\s*=\s*(["'])true\1/.test(element)) {
            failures.push(`${relative(file)}:${lineNumberAt(source, match.index)} Bootstrap Icon must be aria-hidden; expose meaning with visible or visually hidden text`);
        }
    }
}

for (const item of iconLibrary) {
    if (!LucideIcons[toLucideExportName(item.icon)]) {
        failures.push(`data/iconLibrary.js uses unavailable Lucide icon ${item.icon} for ${item.name}`);
    }
}

const helperProbe = renderLucideIcon('tag', 'icon-check-probe', 20);
if (!helperProbe.includes('aria-hidden="true"') || !helperProbe.includes('focusable="false"')) {
    failures.push('renderLucideIcon() must hide decorative SVG output from assistive technology');
}

const allowedLucideView = (file) => {
    const filePath = relative(file);
    return filePath === 'views/index.ejs'
        || filePath.startsWith('views/categories/')
        || filePath === 'views/listings/create.ejs'
        || filePath === 'views/admin/dashboard.ejs'
        || filePath === 'views/admin/approvals.ejs';
};

for (const file of ejsFiles) {
    const source = fs.readFileSync(file, 'utf8');
    if (source.includes('lucideIcon(') && !allowedLucideView(file)) {
        failures.push(`${relative(file)} uses Lucide outside approved category/public-board contexts`);
    }
}

const allowedInlineSvgFiles = new Set([
    'views/partials/nav.ejs',
    'views/partials/theme-toggle.ejs'
]);

const approvedDataVisualizations = new Map([
    ['views/student/dashboard.ejs', ['sales-overview']],
    ['views/partials/admin-donut.ejs', ['admin-composition']],
    ['views/partials/admin-trendline.ejs', ['admin-trend']]
]);

const stripApprovedDataVisualizations = (file, source) => {
    const approvedNames = approvedDataVisualizations.get(relative(file)) || [];
    let remainingSource = source;

    for (const name of approvedNames) {
        const visualizationPattern = new RegExp(
            `<svg\\b[^>]*\\bdata-uc-visualization=(['"])${name}\\1[^>]*>[\\s\\S]*?<\\/svg>`,
            'gi'
        );
        remainingSource = remainingSource.replace(visualizationPattern, '');
    }

    return remainingSource;
};

for (const file of ejsFiles) {
    const source = fs.readFileSync(file, 'utf8');
    const sourceWithoutApprovedVisualizations = stripApprovedDataVisualizations(file, source);

    if (/<svg\b/i.test(sourceWithoutApprovedVisualizations) && !allowedInlineSvgFiles.has(relative(file))) {
        failures.push(`${relative(file)} contains custom inline SVG outside approved brand/theme partials`);
    }
}

const approvedSvgAssets = new Set([
    'public/favicon.svg',
    'public/img/placeholder.svg'
]);

for (const file of walk(path.join(root, 'public')).filter((item) => item.endsWith('.svg'))) {
    const filePath = relative(file);
    if (!approvedSvgAssets.has(filePath)) {
        failures.push(`${filePath} is an unregistered custom SVG asset; document and approve its brand-specific role`);
    }

    const header = fs.readFileSync(file).subarray(0, 512).toString('utf8');
    if (!/<svg\b/i.test(header)) {
        failures.push(`${filePath} does not contain SVG markup despite its .svg extension`);
    }
}

for (const file of walk(path.join(root, 'public/img')).filter((item) => /\.(avif|gif|jpe?g|png|webp)$/i.test(item))) {
    const header = fs.readFileSync(file).subarray(0, 512).toString('utf8');
    if (/<svg\b/i.test(header)) {
        failures.push(`${relative(file)} contains SVG markup under a raster-image extension`);
    }
}

const placeholderAsset = path.join(root, 'public/img/placeholder.svg');
if (!fs.existsSync(placeholderAsset)) {
    failures.push('Missing approved listing placeholder: public/img/placeholder.svg');
}

const placeholderReferenceFiles = [
    ...ejsFiles,
    ...walk(path.join(root, 'src')).filter((file) => file.endsWith('.js')),
    path.join(root, 'DESIGN.md')
];
for (const file of placeholderReferenceFiles) {
    if (fs.readFileSync(file, 'utf8').includes('/img/placeholder.jpg')) {
        failures.push(`${relative(file)} still references the retired mismatched placeholder.jpg asset`);
    }
}

const messagesView = fs.readFileSync(path.join(root, 'views/student/messages/index.ejs'), 'utf8');
for (const status of ['Seen', 'Sent']) {
    if (!messagesView.includes(`visually-hidden">${status}`)) {
        failures.push(`views/student/messages/index.ejs must expose the ${status} message state as visually hidden text`);
    }
}

if (failures.length > 0) {
    console.error('Icon system check failed:');
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
}

console.log(`Icon system check passed (${iconLibrary.length} Lucide catalogue entries verified).`);
