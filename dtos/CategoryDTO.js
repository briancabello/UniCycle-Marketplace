export const CreateCategoryDTO = (body) => {
    return {
        name: body.name ? body.name.trim() : null,
        description: body.description ? body.description.trim() : '',
        icon: body.icon ? body.icon.trim() : 'bi bi-tag', // Default icon
        status: body.status || 'Proposed' // Default status
    };
};

export const UpdateCategoryDTO = (body) => {
    return {
        name: body.name ? body.name.trim() : null,
        description: body.description ? body.description.trim() : '',
        icon: body.icon ? body.icon.trim() : '',
        status: body.status // Admin might send this
    };
};