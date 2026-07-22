import { ok } from '../../shared/result.js';
import { attachBuyerCandidates } from '../listings/saleBuyerCandidates.js';

const ACTIVITY_SERIES = Object.freeze([
    { key: 'view', label: 'Listing Views' },
    { key: 'save', label: 'Saves' },
    { key: 'inquiry', label: 'Inquiries' },
    { key: 'sales', label: 'Completed Sales' }
]);

const formatDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const normalizeActivityDate = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);
    return formatDateKey(value);
};

const formatActivityRange = (startDate, endDate) => {
    if (!startDate || !endDate) return '';

    const sameYear = startDate.getFullYear() === endDate.getFullYear();
    const sameMonth = sameYear && startDate.getMonth() === endDate.getMonth();
    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });

    if (sameMonth) {
        return `${startMonth} ${startDate.getDate()}–${endDate.getDate()}, ${endDate.getFullYear()}`;
    }

    const startLabel = startDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(sameYear ? {} : { year: 'numeric' })
    });
    const endLabel = endDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    return `${startLabel} – ${endLabel}`;
};

const buildActivityPeriods = (dates) => {
    const availableDays = dates.length;
    if (availableDays === 0) return [];

    const periodDays = [...new Set([7, 14, 28].map(days => Math.min(days, availableDays)))];
    return periodDays.map(days => {
        let label = 'Since First Listing';
        if (days === 7) label = 'Past 7 Days';
        if (days === 14) label = 'Past 2 Weeks';
        if (days === 28) label = 'Past 4 Weeks';

        return {
            days,
            label,
            rangeLabel: formatActivityRange(
                dates[availableDays - days].value,
                dates[availableDays - 1].value
            )
        };
    });
};

const buildSellerActivity = (rows, now, days = 28, firstListingAt = null) => {
    const dates = [];
    const endDate = new Date(now);
    endDate.setHours(0, 0, 0, 0);

    const firstListingDate = firstListingAt ? new Date(firstListingAt) : null;
    if (firstListingDate && !Number.isNaN(firstListingDate.getTime())) {
        firstListingDate.setHours(0, 0, 0, 0);
    }

    const windowStart = new Date(endDate);
    windowStart.setDate(endDate.getDate() - (days - 1));
    const startDate = firstListingDate && firstListingDate > windowStart
        ? firstListingDate
        : windowStart;

    if (firstListingDate && firstListingDate <= endDate) {
        for (let cursor = new Date(startDate); cursor <= endDate; cursor.setDate(cursor.getDate() + 1)) {
            const date = new Date(cursor);
            dates.push({
                key: formatDateKey(date),
                label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                value: date
            });
        }
    }

    const counts = new Map();
    for (const row of rows) {
        counts.set(`${row.metric}:${normalizeActivityDate(row.date)}`, Number(row.total || 0));
    }

    const series = ACTIVITY_SERIES.map(({ key, label }) => {
        const values = dates.map(date => ({
            date: date.key,
            label: date.label,
            value: counts.get(`${key}:${date.key}`) || 0
        }));
        const maximum = Math.max(0, ...values.map(point => point.value));
        const points = values.map(point => ({
            ...point,
            percent: maximum === 0 ? 0 : Math.max(8, Math.round((point.value / maximum) * 100))
        }));

        return {
            key,
            label,
            total: values.reduce((sum, point) => sum + point.value, 0),
            points
        };
    });

    const periods = buildActivityPeriods(dates);
    return {
        days: dates.length,
        periods,
        currentPeriod: periods[periods.length - 1] || null,
        hasActivity: series.some(item => item.total > 0),
        series
    };
};

const buildSalesOverview = ({ potentialEarnings, recordedSales }) => {
    const trackedValue = potentialEarnings + recordedSales;
    const recordedShare = trackedValue > 0
        ? Number(((recordedSales / trackedValue) * 100).toFixed(2))
        : 0;

    return {
        potentialEarnings,
        recordedSales,
        trackedValue,
        potentialShare: trackedValue > 0 ? Number((100 - recordedShare).toFixed(2)) : 0,
        recordedShare
    };
};

const buildRecentTransactions = (listings) => listings
    .filter(listing => listing.status === 'Sold'
        && listing.price?.sale !== null
        && listing.soldAt
        && !Number.isNaN(new Date(listing.soldAt).getTime()))
    .sort((left, right) => new Date(right.soldAt) - new Date(left.soldAt))
    .slice(0, 3)
    .map(listing => {
        const buyer = listing.saleDetails?.buyer || null;
        const paymentMethod = listing.saleDetails?.paymentMethod === 'Other'
            ? listing.saleDetails?.paymentMethodOther
            : listing.saleDetails?.paymentMethod;

        return {
            id: listing.id,
            _id: listing._id || listing.id,
            title: listing.title,
            primaryImage: listing.images?.[0]?.path || null,
            salePrice: listing.price.sale,
            soldAt: listing.soldAt,
            buyer,
            buyerName: buyer
                ? [buyer.firstName, buyer.lastName].filter(Boolean).join(' ')
                : 'Buyer not recorded',
            buyerThreadId: listing.saleDetails?.threadId || null,
            paymentStatus: listing.saleDetails?.paymentStatus || null,
            paymentMethod: paymentMethod || null,
            paymentSummary: listing.saleDetails?.paymentStatus && paymentMethod
                ? `${listing.saleDetails.paymentStatus} via ${paymentMethod}`
                : 'Payment not recorded'
        };
    });

export const createDashboardUseCases = ({
    userRepository,
    listingRepository,
    marketplaceReadRepository,
    favoriteRepository,
    messagingRepository,
    caseRepository,
    clock = () => new Date()
}) => ({
    async getDashboard(currentUser) {
        if (currentUser.role === 'admin') {
            // The dashboard leads with the moderation queue + task-led KPIs (queue
            // counts come from res.locals via authMiddleware). Reference/growth
            // metrics now live on Analytics, so we only fetch what this view renders:
            // the pending queue, the 30-day moderation split, the activity feeds, and open cases.
            const [
                pendingListings,
                moderation,
                recentListings,
                recentUsers,
                allCases
            ] = await Promise.all([
                listingRepository.getPendingListings(),
                marketplaceReadRepository.getModerationSummary(30),
                marketplaceReadRepository.getRecentListings(5),
                userRepository.getRecentUsers(5),
                caseRepository ? caseRepository.listForAdmin({}) : []
            ]);

            const openCases = allCases.filter(c =>
                !['resolved', 'closed', 'withdrawn'].includes(c.internalStatus)
            ).slice(0, 5);

            // Approvals inflow this week — derived from the already-loaded queue, so
            // no extra query. (Report/appeal/support inflow comes from res.locals.)
            const weekAgo = new Date(clock().getTime() - 7 * 24 * 60 * 60 * 1000);
            const newApprovalsThisWeek = pendingListings.filter(
                (listing) => listing.createdAt && new Date(listing.createdAt) >= weekAgo
            ).length;

            const thirtyDaysAgo = new Date(clock().getTime() - 30 * 24 * 60 * 60 * 1000);
            const casesResolvedLast30Days = allCases.filter(c => {
                if (!['resolved', 'closed', 'withdrawn'].includes(c.internalStatus)) return false;
                const resolutionDate = c.resolvedAt || c.closedAt || c.updatedAt;
                return resolutionDate && new Date(resolutionDate) >= thirtyDaysAgo;
            }).length;

            return ok({
                view: 'admin/dashboard',
                title: 'Admin Dashboard',
                data: {
                    queue: pendingListings,
                    recentListings,
                    recentUsers,
                    newApprovalsThisWeek,
                    openCases,
                    pulse: {
                        approved: moderation.approved,
                        rejected: moderation.rejected
                    },
                    casesPulse: {
                        resolved: casesResolvedLast30Days
                    }
                }
            });
        }

        const [ownedListings, savedIds, weekly, activityRows] = await Promise.all([
            marketplaceReadRepository.getUserListings(currentUser.id),
            favoriteRepository.getFavoriteListingIds(currentUser.id),
            marketplaceReadRepository.getSellerWeeklyStats(currentUser.id),
            marketplaceReadRepository.getSellerActivity(currentUser.id, 28)
        ]);
        const buyerCandidates = await messagingRepository.listBuyerCandidatesForListings(
            ownedListings.filter(listing => listing.status === 'Active').map(listing => listing.id),
            currentUser.id
        );
        const listings = attachBuyerCandidates(ownedListings, buyerCandidates);
        const stats = {
            total: listings.length,
            active: listings.filter((listing) => listing.status === 'Active').length,
            pending: listings.filter((listing) => listing.status === 'Pending').length,
            drafts: listings.filter((listing) => listing.status === 'Draft').length,
            sold: listings.filter((listing) => listing.status === 'Sold').length,
            saved: savedIds.length
        };
        const activeListingValue = listings
            .filter((listing) => listing.status === 'Active')
            .reduce((sum, listing) => sum + (listing.price?.asking || 0), 0);
        const salesValue = listings
            .filter((listing) => listing.status === 'Sold' && listing.price?.sale !== null)
            .reduce((sum, listing) => sum + (listing.price?.sale || 0), 0);
        const listingDates = listings
            .map(listing => new Date(listing.createdAt))
            .filter(date => !Number.isNaN(date.getTime()));
        const firstListingAt = listingDates.length > 0
            ? new Date(Math.min(...listingDates.map(date => date.getTime())))
            : null;

        return ok({
            view: 'student/dashboard',
            title: 'My Dashboard',
            data: {
                listings,
                stats: { ...stats, weekly },
                salesOverview: buildSalesOverview({
                    potentialEarnings: activeListingValue,
                    recordedSales: salesValue
                }),
                recentTransactions: buildRecentTransactions(listings),
                sellerActivity: buildSellerActivity(activityRows, clock(), 28, firstListingAt)
            }
        });
    }
});
