import { siteContent } from '../data/siteContent.js';

export const getHome = (req, res) => {
    res.render('index', {
        title: 'Home',
        hero: siteContent.hero,
        user: req.user
    });
};