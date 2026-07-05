export const isUSZipCode = (zipCode) => {
    return /^\d{5}(-\d{4})?$/.test((zipCode || '').trim());
};

export const isUSPhoneNumber = (phoneNumber) => {
    return /^\(\d{3}\) \d{3}-\d{4}$/.test((phoneNumber || '').trim());
};
