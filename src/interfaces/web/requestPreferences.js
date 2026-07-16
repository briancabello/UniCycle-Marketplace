export const expectsJsonResponse = (req) => req.get('accept')?.includes('application/json')
    || req.get('x-requested-with') === 'XMLHttpRequest';
