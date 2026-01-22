import Listing from '../models/Listing.js';

export const getDashboard = async (req, res) => {
    try {
        if (req.session.userRole === 'admin') {
            const pendingListings = await Listing.find({ status: 'Pending' }).populate('owner');
            return res.render('admin/dashboard', {
                title: 'Admin Panel',
                queue: pendingListings
            });
        }

        const myListings = await Listing.find({ owner: req.session.userId });
        res.render('student/dashboard', {
            title: 'My Dashboard',
            listings: myListings
        });
    } catch (err) {
        console.error("Dashboard Error:", err);
        res.redirect('/');
    }
};