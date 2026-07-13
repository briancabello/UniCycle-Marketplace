export const attachBuyerCandidates = (listings, candidates) => {
    const candidatesByListing = new Map();
    for (const candidate of candidates) {
        const current = candidatesByListing.get(String(candidate.listingId)) || [];
        current.push(candidate);
        candidatesByListing.set(String(candidate.listingId), current);
    }

    return listings.map(listing => ({
        ...listing,
        buyerCandidates: candidatesByListing.get(String(listing.id)) || []
    }));
};
