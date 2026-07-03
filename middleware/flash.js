export const flash = (req, res, next) => {
    req.session.flash = req.session.flash || {};

    req.flash = (type, message) => {
        if (message === undefined) {
            const messages = req.session.flash[type] || [];
            delete req.session.flash[type];
            return messages;
        }

        req.session.flash[type] = req.session.flash[type] || [];
        req.session.flash[type].push(message);
        return req.session.flash[type];
    };

    next();
};
