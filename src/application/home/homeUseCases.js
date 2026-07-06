import { ok } from '../../shared/result.js';

export const createHomeUseCases = ({ marketplaceReadRepository, siteContent }) => ({
    async getLandingPage() {
        const featuredListings = await marketplaceReadRepository.getFeaturedActiveListings(6);
        const categories = await marketplaceReadRepository.getActiveCategories(6);

        return ok({
            title: 'Home',
            hero: siteContent.hero,
            featuredListings,
            categories
        });
    },

    getLandingPageFallback() {
        return ok({
            title: 'Home',
            hero: siteContent.hero,
            featuredListings: [],
            categories: []
        });
    },

    getHowItWorksPage() {
        return ok({
            title: 'How It Works',
            eyebrow: 'Campus trade, without the runaround',
            headline: 'Post it, agree, meet on campus.',
            intro: 'UniCycle is built for student-to-student exchanges: quick listings, clear messages, and meetups that stay close to campus life.',
            steps: [
                {
                    number: '01',
                    title: 'List the item',
                    body: 'Add the name, price, condition, category, meetup preference, and a few photos. Drafts stay private until images are uploaded and the listing is submitted.'
                },
                {
                    number: '02',
                    title: 'Get reviewed',
                    body: 'Listings go through a simple moderation pass before they appear publicly, so the board stays useful and less noisy.'
                },
                {
                    number: '03',
                    title: 'Agree with the buyer',
                    body: 'Use the listing details and seller contact to settle price, timing, and location before meeting.'
                },
                {
                    number: '04',
                    title: 'Meet and trade',
                    body: 'Choose a visible campus spot, complete the handoff, then mark the listing sold or private when it is no longer available.'
                }
            ],
            notes: [
                'No platform fees.',
                'Campus-first categories.',
                'Seller profiles and listing status keep the board readable.'
            ]
        });
    },

    getSafetyTipsPage() {
        return ok({
            title: 'Safety Tips',
            eyebrow: 'Trade like you still have class after',
            headline: 'Keep every meetup simple, visible, and documented.',
            intro: 'UniCycle keeps the marketplace campus-focused, but smart meetups still matter. These are the rules worth following every time.',
            tips: [
                {
                    title: 'Meet somewhere public',
                    body: 'Use a library entrance, student center, residence hall desk, cafe, or another visible campus area. Avoid isolated rooms, parking lots, or off-campus detours.'
                },
                {
                    title: 'Confirm before you go',
                    body: 'Agree on the exact item, price, condition, time, and payment method before leaving. If details keep changing, pause the trade.'
                },
                {
                    title: 'Inspect the item first',
                    body: 'Check electronics, missing parts, sizes, editions, chargers, stains, damage, and anything that affects the price before paying.'
                },
                {
                    title: 'Use traceable payment when possible',
                    body: 'Cash is simple, but Venmo or another traceable payment can be easier to confirm. Never send money before seeing the item.'
                },
                {
                    title: 'Protect your personal info',
                    body: 'Use campus email or the contact details you are comfortable sharing. Do not send passwords, student ID numbers, dorm room numbers, or banking details.'
                },
                {
                    title: 'Trust the weird feeling',
                    body: 'If a deal feels rushed, confusing, too good to be true, or unsafe, walk away. There will be another listing.'
                }
            ],
            checklist: [
                'Public meetup spot',
                'Item inspected',
                'Price confirmed',
                'Payment complete',
                'Listing marked sold'
            ]
        });
    }
});
