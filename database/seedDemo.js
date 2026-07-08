// Demo data seeder: students, categories, and listings for realistic admin/portal testing.
// Idempotent: skips anything that already exists (matched by username / category name / listing title).
// Run manually: node database/seedDemo.js
import '../src/infrastructure/config/env.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';
import { bcryptPasswordHasher } from '../src/infrastructure/security/bcryptPasswordHasher.js';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'DemoPassword123!';

const students = [
    { firstName: 'Maya', lastName: 'Reyes', username: 'mayar', email: 'maya.reyes@campus.local', bio: 'Junior, sells textbooks at semester end.' },
    { firstName: 'Devon', lastName: 'Okafor', username: 'devono', email: 'devon.okafor@campus.local', bio: 'Engineering senior. Lab gear and calculators.' },
    { firstName: 'Priya', lastName: 'Natarajan', username: 'priyan', email: 'priya.n@campus.local', bio: 'Dorm move-out sales every May.' },
    { firstName: 'Sam', lastName: 'Whitfield', username: 'samw', email: 'sam.whitfield@campus.local', bio: '' },
    { firstName: 'Lena', lastName: 'Kowalski', username: 'lenak', email: 'lena.k@campus.local', bio: 'Art supplies and easels, lightly used.' },
    { firstName: 'Jordan', lastName: 'Baptiste', username: 'jordanb', email: 'jordan.b@campus.local', bio: '' },
    { firstName: 'Chris', lastName: 'Tanaka', username: 'christ', email: 'chris.tanaka@campus.local', bio: 'Cycling club. Bikes, locks, helmets.' },
    { firstName: 'Aisha', lastName: 'Mahmoud', username: 'aisham', email: 'aisha.m@campus.local', bio: '' }
];

const categories = [
    { name: 'Textbooks', description: 'Course books, solution manuals, and study guides.', icon: 'book-open' },
    { name: 'Electronics', description: 'Calculators, laptops, cables, and lab equipment.', icon: 'cpu' },
    { name: 'Dorm & Furniture', description: 'Desks, lamps, mini fridges, and storage.', icon: 'lamp' },
    { name: 'Bikes & Transport', description: 'Bicycles, skateboards, locks, and helmets.', icon: 'bike' },
    { name: 'Art & Supplies', description: 'Sketchbooks, paints, easels, and drafting tools.', icon: 'palette' }
];

const listings = [
    { title: 'Calculus: Early Transcendentals (9th ed.)', category: 'Textbooks', owner: 'mayar', retail: 250, asking: 60, condition: 'Good', status: 'Active', description: 'Highlighting in chapters 1-4 only. No torn pages. Includes solutions manual PDF access card (unused).' },
    { title: 'TI-84 Plus CE Graphing Calculator', category: 'Electronics', owner: 'devono', retail: 150, asking: 70, condition: 'Like New', status: 'Active', description: 'Used one semester for stats. Comes with charging cable and slide cover.' },
    { title: 'Mini Fridge 3.2 cu ft', category: 'Dorm & Furniture', owner: 'priyan', retail: 180, asking: 55, condition: 'Good', status: 'Active', description: 'Works perfectly, quiet. Small dent on the left side. Pickup at West Hall loading dock.' },
    { title: 'Trek FX 1 Hybrid Bike (M frame)', category: 'Bikes & Transport', owner: 'christ', retail: 550, asking: 260, condition: 'Good', status: 'Active', description: 'Tuned up last month at the campus bike co-op. New brake pads. Includes U-lock.' },
    { title: 'Organic Chemistry Model Kit', category: 'Textbooks', owner: 'lenak', retail: 45, asking: 15, condition: 'Like New', status: 'Active', description: 'All pieces present. Used for one lab section.' },
    { title: 'IKEA Desk Lamp + LED Bulb', category: 'Dorm & Furniture', owner: 'samw', retail: 25, asking: 8, condition: 'Fair', status: 'Active', description: 'Shade has a small scuff. Bulb included, warm white.' },
    { title: 'Wacom Intuos S Drawing Tablet', category: 'Electronics', owner: 'lenak', retail: 80, asking: 40, condition: 'Like New', status: 'Pending', description: 'Barely used, bought for a digital art elective. Pen and USB cable included.' },
    { title: 'Physics for Scientists & Engineers Vol. 2', category: 'Textbooks', owner: 'devono', retail: 210, asking: 50, condition: 'Fair', status: 'Pending', description: 'Cover wear, binding solid. All chapters intact.' },
    { title: 'Longboard 41" Pintail', category: 'Bikes & Transport', owner: 'jordanb', retail: 120, asking: 45, condition: 'Good', status: 'Pending', description: 'Wheels recently replaced. Great for campus commutes.' },
    { title: 'Acrylic Paint Set (24 tubes) + Easel', category: 'Art & Supplies', owner: 'aisham', retail: 95, asking: 35, condition: 'Good', status: 'Draft', description: 'About 80% of paint remaining. Tabletop easel, folds flat.' },
    { title: 'Dorm Bookshelf, 3-tier', category: 'Dorm & Furniture', owner: 'mayar', retail: 60, asking: 20, condition: 'Good', status: 'Sold', description: 'Solid wood, assembled. You haul from North Quad.' },
    { title: 'Noise Cancelling Headphones (worn cable)', category: 'Electronics', owner: 'samw', retail: 200, asking: 30, condition: 'Poor', status: 'Rejected', rejectionReason: 'Please add photos showing the cable damage so buyers can judge condition.', description: 'Left channel cuts out sometimes. Sold as-is for parts or repair.' }
];

const run = async () => {
    const hashedPassword = await bcryptPasswordHasher.hash(DEMO_PASSWORD);

    // Admin (moderator) for approvals and category ownership
    const [adminRows] = await db.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
    if (adminRows.length === 0) {
        console.error('No admin user found. Run `npm run db:seed:admin` first.');
        process.exit(1);
    }
    const adminId = adminRows[0].id;

    // Users
    const userIds = {};
    for (const s of students) {
        const [existing] = await db.query('SELECT id FROM users WHERE username = ? LIMIT 1', [s.username]);
        if (existing.length > 0) {
            userIds[s.username] = existing[0].id;
            console.log(`user exists:     ${s.username}`);
            continue;
        }
        const [result] = await db.query(
            `INSERT INTO users
                (first_name, last_name, username, email, password, role, account_status,
                 date_of_birth, phone_number, street, city, state, zip_code, bio)
             VALUES (?, ?, ?, ?, ?, 'student', 'Active', '2003-09-15', '(555) 010-2000',
                 '12 Campus Way', 'Campus City', 'CA', '90001', ?)`,
            [s.firstName, s.lastName, s.username, s.email, hashedPassword, s.bio]
        );
        userIds[s.username] = result.insertId;
        console.log(`user created:    ${s.username}`);
    }

    // Categories (system-owned, Active)
    const categoryIds = {};
    for (const c of categories) {
        const [existing] = await db.query('SELECT id FROM categories WHERE name = ? LIMIT 1', [c.name]);
        if (existing.length > 0) {
            categoryIds[c.name] = existing[0].id;
            console.log(`category exists: ${c.name}`);
            continue;
        }
        const [result] = await db.query(
            `INSERT INTO categories (name, description, icon, status, created_by, approved_by, approved_at)
             VALUES (?, ?, ?, 'Active', ?, ?, NOW())`,
            [c.name, c.description, c.icon, adminId, adminId]
        );
        categoryIds[c.name] = result.insertId;
        console.log(`category created: ${c.name}`);
    }

    // Listings
    for (const l of listings) {
        const [existing] = await db.query('SELECT id FROM listings WHERE title = ? LIMIT 1', [l.title]);
        if (existing.length > 0) {
            console.log(`listing exists:  ${l.title}`);
            continue;
        }
        const moderated = ['Active', 'Sold', 'Rejected'].includes(l.status);
        await db.query(
            `INSERT INTO listings
                (title, description, category_id, owner_id, retail_price, asking_price,
                 item_condition, status, views, meetup_location, moderated_by, moderated_at, rejection_reason)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Campus Center', ?, ${moderated ? 'NOW()' : 'NULL'}, ?)`,
            [
                l.title, l.description, categoryIds[l.category], userIds[l.owner],
                l.retail, l.asking, l.condition, l.status,
                Math.floor(Math.random() * 120),
                moderated ? adminId : null,
                l.rejectionReason || null
            ]
        );
        console.log(`listing created: ${l.title} [${l.status}]`);
    }

    console.log(`\nDone. Demo student password: ${DEMO_PASSWORD}`);
    await db.end();
};

run().catch(async (error) => {
    console.error('Demo seed failed:', error.message);
    await db.end();
    process.exit(1);
});
