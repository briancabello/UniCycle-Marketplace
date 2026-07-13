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
    { title: 'Canon DSLR Starter Kit for Media Class', category: 'Electronics', owner: 'aisham', retail: 620, asking: 280, condition: 'Good', status: 'Pending', description: 'Camera body, kit lens, charger, strap, and padded sleeve. Great for intro media production classes.' },
    { title: 'Physics for Scientists & Engineers Vol. 2', category: 'Textbooks', owner: 'devono', retail: 210, asking: 50, condition: 'Fair', status: 'Pending', description: 'Cover wear, binding solid. All chapters intact.' },
    { title: 'Longboard 41" Pintail', category: 'Bikes & Transport', owner: 'jordanb', retail: 120, asking: 45, condition: 'Good', status: 'Pending', description: 'Wheels recently replaced. Great for campus commutes.' },
    { title: 'Acrylic Paint Set (24 tubes) + Easel', category: 'Art & Supplies', owner: 'aisham', retail: 95, asking: 35, condition: 'Good', status: 'Draft', description: 'About 80% of paint remaining. Tabletop easel, folds flat.' },
    { title: 'Dorm Bookshelf, 3-tier', category: 'Dorm & Furniture', owner: 'mayar', retail: 60, asking: 20, salePrice: 18, condition: 'Good', status: 'Sold', description: 'Solid wood, assembled. You haul from North Quad.' },
    { title: 'Noise Cancelling Headphones (worn cable)', category: 'Electronics', owner: 'samw', retail: 200, asking: 30, condition: 'Poor', status: 'Rejected', rejectionReason: 'Please add photos showing the cable damage so buyers can judge condition.', description: 'Left channel cuts out sometimes. Sold as-is for parts or repair.' }
];

const approvalGalleryImages = [
    '/uploads/listings/12-1783665051129-73e81c755fdc6b8117060b0cfa158a1d.png',
    '/uploads/listings/12-1783665090661-1964fd6e04b002f4ff341b75e85b3b39.png',
    '/uploads/listings/12-1783665134010-6a4240208c5d3cfb4ff19ff98cb1c4f0.png',
    '/uploads/listings/12-1783665190840-6c9eb53bd5f4287a0c7c9781964ba19a.png',
    '/uploads/listings/12-1783665236155-a43e74aa05b11e953827167525582a3b.png'
];

const editRequestImages = [
    '/uploads/listings/3-1783658630768-9bdba74b89719dbeae403e609d989cdd.png',
    '/uploads/listings/3-1783658630771-29402cd0589a605e0f82991bf3a27158.png'
];

const editRequestListing = {
    title: 'Compact Rolling Cart for Dorm Storage',
    pendingTitle: 'Compact Rolling Cart + Laundry Basket Set',
    category: 'Dorm & Furniture',
    owner: 'priyan',
    retail: 88,
    asking: 34,
    condition: 'Good',
    description: 'Three-tier rolling cart for snacks, toiletries, or studio supplies. Wheels lock and shelves are clean.',
    pendingRetail: 98,
    pendingAsking: 42,
    pendingCondition: 'Like New',
    pendingMeetupLocation: 'Library lobby after 5 PM',
    pendingDescription: 'Three-tier rolling cart bundled with a collapsible laundry basket. Clean shelves, locking wheels, and no rust.'
};

const filenameFromPath = (imagePath) => imagePath.split('/').pop();

const ensureListingImages = async (listingId, imagePaths, { approved = false, pending = false } = {}) => {
    for (const imagePath of imagePaths) {
        const [existing] = await db.query(
            'SELECT id FROM listing_images WHERE listing_id = ? AND path = ? LIMIT 1',
            [listingId, imagePath]
        );

        if (existing.length > 0) {
            await db.query(
                'UPDATE listing_images SET is_approved = ?, is_pending = ? WHERE id = ?',
                [approved, pending, existing[0].id]
            );
            console.log(`image exists:    listing ${listingId} ${filenameFromPath(imagePath)}`);
            continue;
        }

        await db.query(
            `INSERT INTO listing_images (listing_id, path, filename, is_approved, is_pending)
             VALUES (?, ?, ?, ?, ?)`,
            [listingId, imagePath, filenameFromPath(imagePath), approved, pending]
        );
        console.log(`image created:   listing ${listingId} ${filenameFromPath(imagePath)}`);
    }
};

const findListingByTitles = async (titles) => {
    const placeholders = titles.map(() => '?').join(', ');
    const [rows] = await db.query(
        `SELECT id, title, status, pending_status
         FROM listings
         WHERE title IN (${placeholders})
         ORDER BY id ASC
         LIMIT 1`,
        titles
    );
    return rows[0] || null;
};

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
        const soldAt = l.status === 'Sold'
            ? new Date(Date.now() - (2 * 24 * 60 * 60 * 1000))
            : null;
        const [result] = await db.query(
            `INSERT INTO listings
                (title, description, category_id, owner_id, retail_price, asking_price,
                 sale_price, item_condition, status, sold_at, views, meetup_location,
                 moderated_by, moderated_at, rejection_reason)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Campus Center', ?, ${moderated ? 'NOW()' : 'NULL'}, ?)`,
            [
                l.title, l.description, categoryIds[l.category], userIds[l.owner],
                l.retail, l.asking, l.salePrice ?? null, l.condition, l.status, soldAt,
                Math.floor(Math.random() * 120),
                moderated ? adminId : null,
                l.rejectionReason || null
            ]
        );

        if (l.status !== 'Draft') {
            const fromStatus = l.status === 'Sold'
                ? 'Active'
                : (l.status === 'Active' || l.status === 'Rejected' ? 'Pending' : 'Draft');
            const changedBy = ['Pending', 'Sold'].includes(l.status) ? userIds[l.owner] : adminId;
            await db.query(
                `INSERT INTO listing_status_events (
                    listing_id, from_status, to_status, changed_by, sale_price, created_at
                 ) VALUES (?, ?, ?, ?, ?, COALESCE(?, NOW()))`,
                [result.insertId, fromStatus, l.status, changedBy, l.salePrice ?? null, soldAt]
            );
        }
        console.log(`listing created: ${l.title} [${l.status}]`);
    }

    // Approval QA: a pending multi-photo listing exercises the image-forward
    // review gallery and thumbnail swapping in /admin/approvals.
    const [multiPhotoRows] = await db.query(
        'SELECT id, status FROM listings WHERE title = ? LIMIT 1',
        ['Canon DSLR Starter Kit for Media Class']
    );
    if (multiPhotoRows.length > 0 && multiPhotoRows[0].status === 'Pending') {
        await ensureListingImages(multiPhotoRows[0].id, approvalGalleryImages, { approved: false, pending: false });
    } else if (multiPhotoRows.length > 0) {
        console.log('multi-photo QA listing already moved out of Pending; images left unchanged.');
    }

    // Approval QA: an active listing with pending edits exercises the diff view.
    let editListing = await findListingByTitles([editRequestListing.title, editRequestListing.pendingTitle]);

    if (!editListing) {
        const [result] = await db.query(
            `INSERT INTO listings
                (title, description, category_id, owner_id, retail_price, asking_price,
                 item_condition, status, views, meetup_location, moderated_by, moderated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', 37, 'Campus Center', ?, NOW())`,
            [
                editRequestListing.title,
                editRequestListing.description,
                categoryIds[editRequestListing.category],
                userIds[editRequestListing.owner],
                editRequestListing.retail,
                editRequestListing.asking,
                editRequestListing.condition,
                adminId
            ]
        );
        editListing = {
            id: result.insertId,
            title: editRequestListing.title,
            status: 'Active',
            pending_status: 'None'
        };
        console.log(`listing created: ${editRequestListing.title} [Active edit QA]`);
    }

    await ensureListingImages(editListing.id, editRequestImages, { approved: true, pending: false });

    if (editListing.status === 'Active' && editListing.pending_status === 'None' && editListing.title === editRequestListing.title) {
        await db.query(
            `UPDATE listings
             SET pending_title = ?,
                 pending_description = ?,
                 pending_category_id = ?,
                 pending_retail_price = ?,
                 pending_asking_price = ?,
                 pending_condition = ?,
                 pending_meetup_location = ?,
                 pending_status = 'Pending Review'
             WHERE id = ?`,
            [
                editRequestListing.pendingTitle,
                editRequestListing.pendingDescription,
                categoryIds[editRequestListing.category],
                editRequestListing.pendingRetail,
                editRequestListing.pendingAsking,
                editRequestListing.pendingCondition,
                editRequestListing.pendingMeetupLocation,
                editListing.id
            ]
        );
        console.log(`edit request seeded: ${editRequestListing.title}`);
    } else if (editListing.pending_status === 'Pending Review') {
        console.log(`edit request exists: ${editListing.title}`);
    } else {
        console.log(`edit request skipped: ${editListing.title} has already moved past the seed state.`);
    }

    console.log(`\nDone. Demo student password: ${DEMO_PASSWORD}`);
    await db.end();
};

run().catch(async (error) => {
    console.error('Demo seed failed:', error.message);
    await db.end();
    process.exit(1);
});
