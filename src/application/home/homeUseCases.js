import { ok } from '../../shared/result.js';

const legalPages = {
    terms: {
        title: 'Terms',
        eyebrow: 'Fine Print',
        headline: 'Terms for using UniCycle.',
        intro: 'UniCycle is a student marketplace for campus handoffs. These terms explain the basic rules for listings, accounts, trades, and platform use.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Use the marketplace honestly',
                body: 'Post real items, use accurate photos, describe condition clearly, and keep prices and meetup details understandable. Do not post illegal, unsafe, counterfeit, restricted, or misleading items.'
            },
            {
                title: 'Accounts are your responsibility',
                body: 'Keep your login details private and use information you are allowed to share. You are responsible for activity tied to your account and for keeping your profile details current.'
            },
            {
                title: 'Student trades happen between users',
                body: 'UniCycle helps students discover listings and coordinate campus handoffs. Buyers and sellers are responsible for checking items, agreeing on price, choosing payment, and completing the exchange.'
            },
            {
                title: 'Listings can be reviewed or removed',
                body: 'We may review, hide, reject, or remove listings that appear unsafe, inaccurate, spammy, off-topic, or against these terms. We may also limit accounts that misuse the board.'
            },
            {
                title: 'No platform fees',
                body: 'UniCycle does not charge platform fees for student trades. Any payment for an item is handled directly between buyer and seller.'
            },
            {
                title: 'Use common sense at meetups',
                body: 'Meet in visible campus locations, inspect items before paying, and walk away from rushed or unclear trades. Safety guidance is part of using the marketplace responsibly.'
            }
        ]
    },
    privacy: {
        title: 'Privacy',
        eyebrow: 'Your Data',
        headline: 'Privacy in plain language.',
        intro: 'UniCycle only needs enough information to run student accounts, listings, messages, moderation, and basic marketplace safety.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Information you provide',
                body: 'We collect account details, profile information, listing content, uploaded images, categories, prices, item condition, and contact details you choose to share.'
            },
            {
                title: 'Information created by use',
                body: 'We may store activity such as listing views, listing status, session data, moderation actions, timestamps, and basic request information needed to keep the app working.'
            },
            {
                title: 'How information is used',
                body: 'We use information to show listings, manage accounts, support moderation, protect the board from misuse, improve reliability, and help students complete campus trades.'
            },
            {
                title: 'What is visible to others',
                body: 'Public listings can show item details, images, price, condition, category, seller profile information, and other details needed for buyers to evaluate the item.'
            },
            {
                title: 'What we do not sell',
                body: 'UniCycle does not sell student personal information. The project is built around a no platform fee marketplace model.'
            },
            {
                title: 'Your choices',
                body: 'You can update profile details, edit listings, remove images, mark listings unavailable, or contact us if something should be corrected or removed.'
            }
        ]
    },
    cookies: {
        title: 'Cookies',
        eyebrow: 'Browser Storage',
        headline: 'Cookies that keep the app usable.',
        intro: 'UniCycle uses essential cookies and local browser storage to keep sessions, preferences, and basic app behavior working.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Essential session cookies',
                body: 'Session cookies keep you logged in, protect account routes, and help the server remember your current visit. The app cannot work properly without them.'
            },
            {
                title: 'Preference storage',
                body: 'The interface may store choices such as theme preference in your browser so the app feels consistent when you return.'
            },
            {
                title: 'No ad tracking cookies',
                body: 'UniCycle does not rely on advertising cookies or cross-site ad tracking for the marketplace experience.'
            },
            {
                title: 'Managing cookies',
                body: 'You can clear or block cookies in your browser settings. If you block essential cookies, login and account features may stop working.'
            }
        ]
    }
};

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
    },

    getLegalPage(pageKey) {
        return ok({
            publicPage: 'legal',
            ...legalPages[pageKey]
        });
    }
});
