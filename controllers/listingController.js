import Listing from '../models/Listing.js';

// GET: Render the Form
export const getCreateListing = (req, res) => {
    res.render('listings/create', {
        title: 'Sell Item',
        user: req.user
    });
};

// POST: Save the Draft
export const postCreateListing = async (req, res) => {
    try {
        const { title, description, category, retailPrice, askingPrice } = req.body;

        // Create the new listing object
        const newListing = new Listing({
            title,
            description,
            // Categories are usually IDs, but for now we store the string key (e.g., 'textbooks')
            category,
            price: {
                retail: retailPrice,
                asking: askingPrice
            },
            owner: req.session.userId, // Link to the logged-in student
            status: 'Draft', // COMPLIANCE: BR-005 (Starts as Draft)
            images: [] // No images yet (UC-04 is the next step)
        });

        await newListing.save();

        req.flash('success_msg', 'Item draft created! Now upload your images.');
        // TODO: In the next step, we will redirect to the Image Upload page
        // For now, go back to dashboard to see the draft
        res.redirect('/dashboard');

    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error creating listing. Please try again.');
        res.redirect('/listings/create');
    }
};

// GET: Browse Page (Placeholder)
export const getIndex = async (req, res) => {
    try {
        const listings = await Listing.find({ status: 'Active' }).sort({ createdAt: -1 });
        res.render('listings/index', {
            title: 'Browse Listings',
            listings,
            user: req.user
        });
    } catch (error) {
        console.error(error);
        res.redirect('/');
    }
};