export const supportContent = {
    categories: [
        {
            slug: 'buying',
            label: 'Buying',
            description: 'Evaluate a listing, agree on the details, and complete a campus handoff.'
        },
        {
            slug: 'selling',
            label: 'Selling',
            description: 'Create an accurate listing and manage it through the handoff.'
        },
        {
            slug: 'listings-categories',
            label: 'Listings & Categories',
            description: 'Understand listing review, categories, edits, and availability.'
        },
        {
            slug: 'account-profile',
            label: 'Account & Profile',
            description: 'Keep your student account accurate, private, and accessible.'
        },
        {
            slug: 'messages-communication',
            label: 'Messages & Communication',
            description: 'Coordinate clearly without sharing information a trade does not need.'
        },
        {
            slug: 'campus-meetup-safety',
            label: 'Campus Meetup Safety',
            description: 'Plan a visible, low-pressure exchange and know when to walk away.'
        },
        {
            slug: 'reports-moderation',
            label: 'Reports & Moderation',
            description: 'Flag marketplace concerns and understand what happens next.'
        },
        {
            slug: 'privacy-security',
            label: 'Privacy & Security',
            description: 'Protect credentials, recognize scams, and limit personal data sharing.'
        }
    ],
    featuredSlugs: [
        'plan-a-safe-campus-meetup',
        'inspect-before-you-pay',
        'recognize-payment-and-phishing-scams',
        'report-a-listing-or-conversation'
    ],
    articles: [
        {
            slug: 'inspect-before-you-pay',
            category: 'buying',
            title: 'Inspect an item before you pay',
            summary: 'A practical handoff checklist for confirming condition, included parts, and the agreed price.',
            keywords: ['buyer', 'condition', 'payment', 'electronics', 'refund'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Confirm the listing in person',
                    paragraphs: [
                        'Compare the item with its photos and description before paying. Check the model, size, edition, visible wear, missing parts, and anything else that affected your decision.',
                        'For electronics, ask to see the device power on and test the basic features you rely on. Do not let a rushed meetup replace a reasonable inspection.'
                    ]
                },
                {
                    heading: 'Finish the handoff deliberately',
                    steps: [
                        'Repeat the final price and what is included.',
                        'Inspect and test the item before sending payment.',
                        'Confirm the payment was received before leaving.',
                        'Keep the listing and message thread available until the exchange is settled.'
                    ]
                },
                {
                    heading: 'Know the platform boundary',
                    paragraphs: [
                        'UniCycle helps students discover listings and coordinate campus handoffs. It does not hold payments, guarantee a trade, recover funds, or issue refunds.'
                    ]
                }
            ],
            related: ['plan-a-safe-campus-meetup', 'recognize-payment-and-phishing-scams']
        },
        {
            slug: 'contact-a-seller-clearly',
            category: 'buying',
            title: 'Contact a seller clearly',
            summary: 'Ask the few questions that help you decide before arranging a meetup.',
            keywords: ['buyer', 'seller', 'questions', 'message', 'availability'],
            updatedAt: 'July 2026',
            readTime: '2 min read',
            sections: [
                {
                    heading: 'Start with the listing',
                    paragraphs: [
                        'Read the full description first. Ask about details that are missing or unclear, such as exact condition, included accessories, edition, measurements, or whether the item is still available.'
                    ]
                },
                {
                    heading: 'Agree before travelling',
                    steps: [
                        'Name the exact listing you are asking about.',
                        'Confirm the price, item condition, and included parts.',
                        'Choose a specific public campus location and time.',
                        'Keep the conversation in the marketplace thread when possible.'
                    ]
                }
            ],
            related: ['inspect-before-you-pay', 'keep-marketplace-messages-safe']
        },
        {
            slug: 'create-an-accurate-listing',
            category: 'selling',
            title: 'Create an accurate listing',
            summary: 'Give buyers enough detail to evaluate the item without creating avoidable back-and-forth.',
            keywords: ['seller', 'photos', 'price', 'condition', 'description'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Show the item as it is',
                    paragraphs: [
                        'Use current photos, choose the closest condition, and describe damage or missing parts plainly. A useful title names the item rather than advertising it with vague claims.'
                    ]
                },
                {
                    heading: 'Make the handoff predictable',
                    steps: [
                        'Set a realistic price and say whether it is firm.',
                        'List important model, size, edition, or compatibility details.',
                        'Describe what is included and what is not.',
                        'Keep the listing status current once it is sold or unavailable.'
                    ]
                }
            ],
            related: ['why-listings-are-reviewed', 'plan-a-safe-campus-meetup']
        },
        {
            slug: 'why-listings-are-reviewed',
            category: 'listings-categories',
            title: 'Why listings are reviewed',
            summary: 'How the moderation pass keeps the board accurate, relevant, and safer to browse.',
            keywords: ['pending', 'approved', 'rejected', 'moderation', 'category'],
            updatedAt: 'July 2026',
            readTime: '2 min read',
            sections: [
                {
                    heading: 'A focused marketplace needs a review step',
                    paragraphs: [
                        'Listings are reviewed before they appear publicly. The review checks whether the item fits the campus marketplace, uses an appropriate category, and provides understandable information without prohibited or unsafe content.'
                    ]
                },
                {
                    heading: 'If a listing needs changes',
                    paragraphs: [
                        'Use the moderation reason as a concrete editing checklist. Correct the relevant details instead of creating duplicate listings. If the reason is unclear, contact Support with the listing title and the message you received.'
                    ]
                }
            ],
            related: ['create-an-accurate-listing', 'report-a-listing-or-conversation']
        },
        {
            slug: 'protect-your-student-account',
            category: 'account-profile',
            title: 'Protect your student account',
            summary: 'Use a unique password and keep credentials, student IDs, and recovery information private.',
            keywords: ['account', 'password', 'login', 'student id', 'security'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Treat credentials as private',
                    paragraphs: [
                        'UniCycle staff should never need your password. Do not share passwords, verification codes, student ID numbers, banking details, or screenshots containing account recovery information.'
                    ]
                },
                {
                    heading: 'Respond to suspicious activity',
                    steps: [
                        'Stop replying to the suspicious request.',
                        'Change a reused or exposed password immediately.',
                        'Save the relevant marketplace context without forwarding private credentials.',
                        'Contact Support and describe what happened.'
                    ]
                }
            ],
            related: ['recognize-payment-and-phishing-scams', 'keep-marketplace-messages-safe']
        },
        {
            slug: 'keep-marketplace-messages-safe',
            category: 'messages-communication',
            title: 'Keep marketplace messages safe',
            summary: 'Share only what the exchange needs and keep important agreements connected to the listing.',
            keywords: ['messages', 'phone', 'email', 'privacy', 'conversation'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Keep context together',
                    paragraphs: [
                        'Use the marketplace conversation to confirm the item, price, condition, time, and public location. This gives both students a clear record of what was agreed.'
                    ]
                },
                {
                    heading: 'Share less personal information',
                    paragraphs: [
                        'A trade does not require your password, student ID number, home address, dorm room number, banking login, or verification codes. Move away from the platform only when you understand what information you are giving up.'
                    ]
                }
            ],
            related: ['contact-a-seller-clearly', 'report-a-listing-or-conversation']
        },
        {
            slug: 'plan-a-safe-campus-meetup',
            category: 'campus-meetup-safety',
            title: 'Plan a safe campus meetup',
            summary: 'Choose a visible location, confirm the details, and keep an easy exit from the exchange.',
            keywords: ['meetup', 'campus', 'public', 'location', 'safety'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Use a visible campus location',
                    paragraphs: [
                        'Choose a student centre, library entrance, staffed residence desk, campus cafe, or another busy location during open hours. Avoid isolated rooms, vehicles, parking areas, and unexpected off-campus changes.'
                    ]
                },
                {
                    heading: 'Keep control of the plan',
                    steps: [
                        'Confirm the item, price, time, and exact location in the message thread.',
                        'Tell someone where you are going when the exchange feels unusual.',
                        'Bring only the payment and personal information the trade requires.',
                        'Leave if the location, item, price, or behaviour changes unexpectedly.'
                    ]
                }
            ],
            related: ['inspect-before-you-pay', 'when-a-safety-concern-is-urgent']
        },
        {
            slug: 'report-a-listing-or-conversation',
            category: 'reports-moderation',
            title: 'Report a listing or conversation',
            summary: 'Use the report action where the concern happened so moderators receive the right context.',
            keywords: ['report', 'listing', 'conversation', 'message', 'moderation'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Report from the source',
                    paragraphs: [
                        'Use the report action on the listing or marketplace conversation whenever possible. A contextual report is more useful than copying fragments into a general inquiry because it identifies the content and people involved.'
                    ]
                },
                {
                    heading: 'Describe observable facts',
                    steps: [
                        'Explain what happened and when.',
                        'Identify the specific listing, message, or behaviour involved.',
                        'Separate what you saw from what you suspect.',
                        'Do not include passwords, banking credentials, or unrelated private information.'
                    ]
                },
                {
                    heading: 'For immediate danger',
                    paragraphs: [
                        'Do not wait for a platform response. Call 911 or contact campus security through your school’s official directory, then move to a safe place.'
                    ]
                }
            ],
            related: ['when-a-safety-concern-is-urgent', 'keep-marketplace-messages-safe']
        },
        {
            slug: 'what-happens-after-a-report',
            category: 'reports-moderation',
            title: 'What happens after a report',
            summary: 'Reports are reviewed in context; a report count alone does not decide an outcome.',
            keywords: ['report', 'review', 'moderation', 'penalty', 'outcome'],
            updatedAt: 'July 2026',
            readTime: '3 min read',
            sections: [
                {
                    heading: 'Context comes before action',
                    paragraphs: [
                        'A report is a request for review, not proof by itself. Moderators should examine the relevant listing or conversation context and record the reason for any enforcement decision. Repeated report counts must not trigger punishment automatically.'
                    ]
                },
                {
                    heading: 'Privacy limits what can be shared',
                    paragraphs: [
                        'Support can acknowledge a report and may explain general next steps, but it may not disclose another student’s private information or every moderation detail.'
                    ]
                }
            ],
            related: ['report-a-listing-or-conversation', 'when-a-safety-concern-is-urgent']
        },
        {
            slug: 'recognize-payment-and-phishing-scams',
            category: 'privacy-security',
            title: 'Recognize payment and phishing scams',
            summary: 'Pause when a trade adds urgency, unusual links, advance payment, codes, or credential requests.',
            keywords: ['scam', 'phishing', 'payment', 'link', 'verification code'],
            updatedAt: 'July 2026',
            readTime: '4 min read',
            sections: [
                {
                    heading: 'Common warning signs',
                    steps: [
                        'A request to pay before seeing the item.',
                        'A link asking you to sign in, verify an account, or receive money.',
                        'A request for a password, banking login, one-time code, gift card, or deposit.',
                        'Pressure to move quickly because of a fabricated emergency or competing buyer.',
                        'A payment screenshot that does not match activity in your own account.'
                    ]
                },
                {
                    heading: 'Stop and verify independently',
                    paragraphs: [
                        'Open payment and campus services from a bookmark or official site rather than a message link. Verify payment inside your own account. If the story changes when you slow down, end the trade and report the relevant context.'
                    ]
                }
            ],
            related: ['protect-your-student-account', 'inspect-before-you-pay']
        },
        {
            slug: 'when-a-safety-concern-is-urgent',
            category: 'campus-meetup-safety',
            title: 'When a safety concern is urgent',
            summary: 'Use emergency and campus resources first when someone may be in immediate danger.',
            keywords: ['urgent', 'emergency', '911', 'campus security', 'threat'],
            updatedAt: 'July 2026',
            readTime: '2 min read',
            sections: [
                {
                    heading: 'The platform is not an emergency service',
                    paragraphs: [
                        'If you or someone else may be in immediate danger, call 911. Use your school’s official directory to contact campus security. Move toward a staffed or public place and tell someone you trust where you are.'
                    ]
                },
                {
                    heading: 'Report after you are safe',
                    paragraphs: [
                        'Preserve the relevant listing or conversation and report it after immediate safety needs are handled. Do not confront another person to collect more evidence.'
                    ]
                }
            ],
            related: ['report-a-listing-or-conversation', 'plan-a-safe-campus-meetup']
        },
        {
            slug: 'contact-support-with-useful-context',
            category: 'account-profile',
            title: 'Contact Support with useful context',
            summary: 'Include enough detail to identify the issue without sending sensitive credentials.',
            keywords: ['support', 'contact', 'technical issue', 'feedback', 'help'],
            updatedAt: 'July 2026',
            readTime: '2 min read',
            sections: [
                {
                    heading: 'Describe the outcome you expected',
                    steps: [
                        'Name the page, listing, or account area involved.',
                        'Explain what you tried and what happened instead.',
                        'Include the approximate time and exact error wording when useful.',
                        'Remove passwords, payment details, student IDs, and unrelated personal information.'
                    ]
                },
                {
                    heading: 'Choose the contextual route for marketplace concerns',
                    paragraphs: [
                        'General contact is best for questions, feedback, and technical issues. Use a listing or conversation report when the concern is tied to marketplace content so the relevant context stays attached.'
                    ]
                }
            ],
            related: ['report-a-listing-or-conversation', 'protect-your-student-account']
        }
    ]
};
