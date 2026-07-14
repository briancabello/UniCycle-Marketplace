const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const enforceSameOriginWrites = (req, res, next) => {
    if (!UNSAFE_METHODS.has(req.method)) return next();

    const expectedOrigin = `${req.protocol}://${req.get('host')}`;
    const origin = req.get('origin');
    const referer = req.get('referer');
    let suppliedOrigin = origin || null;
    if (!suppliedOrigin && referer) {
        try {
            suppliedOrigin = new URL(referer).origin;
        } catch {
            suppliedOrigin = 'invalid';
        }
    }

    if (suppliedOrigin && suppliedOrigin !== expectedOrigin) {
        return res.status(403).render('403', {
            title: 'Request Blocked',
            user: req.user || null,
            message: 'This request did not originate from UniCycle.'
        });
    }

    return next();
};
