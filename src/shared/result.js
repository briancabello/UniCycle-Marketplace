export const ok = (value = {}) => ({
    ok: true,
    value
});

export const fail = (message, code = 'APPLICATION_ERROR', details = {}) => ({
    ok: false,
    error: {
        code,
        message,
        details
    }
});

export const isFailure = (result) => !result?.ok;
