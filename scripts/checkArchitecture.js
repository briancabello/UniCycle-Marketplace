import fs from 'fs';
import path from 'path';

const root = process.cwd();

const walk = (dir) => {
    if (!fs.existsSync(dir)) return [];

    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(fullPath);
        return entry.isFile() && fullPath.endsWith('.js') ? [fullPath] : [];
    });
};

const relative = (file) => path.relative(root, file);

const rules = [
    {
        name: 'domain/application must not import web or infrastructure',
        files: [
            ...walk(path.join(root, 'src/domain')),
            ...walk(path.join(root, 'src/application'))
        ],
        forbidden: [
            /from ['"].*interfaces\//,
            /from ['"].*infrastructure\//,
            /from ['"]express['"]/,
            /from ['"]mysql2/,
            /from ['"]bcryptjs['"]/,
            /from ['"]multer['"]/,
            /from ['"]fs['"]/,
            /from ['"]path['"]/
        ]
    },
    {
        name: 'web controllers must not import repositories directly',
        files: walk(path.join(root, 'src/interfaces/web/controllers')),
        forbidden: [
            /from ['"].*repositories\//
        ]
    },
    {
        name: 'routes must not import repositories or use cases directly',
        files: walk(path.join(root, 'src/interfaces/web/routes')),
        forbidden: [
            /from ['"].*repositories\//,
            /from ['"].*application\//
        ]
    }
];

const failures = [];

for (const rule of rules) {
    for (const file of rule.files) {
        const source = fs.readFileSync(file, 'utf8');

        for (const pattern of rule.forbidden) {
            if (pattern.test(source)) {
                failures.push(`${rule.name}: ${relative(file)} matched ${pattern}`);
            }
        }
    }
}

if (failures.length > 0) {
    console.error('Architecture check failed:');
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
}

console.log('Architecture check passed.');
