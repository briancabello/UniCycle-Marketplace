import {
    normalizeLucideIconName
} from '../view-helpers/lucideIcons.js';

export const toCreateCategoryCommand = (body) => ({
    name: body.name ? body.name.trim() : null,
    description: body.description ? body.description.trim() : '',
    icon: normalizeLucideIconName(body.icon ? body.icon.trim() : 'tag'),
    status: body.status
});

export const toUpdateCategoryCommand = (body) => ({
    name: body.name ? body.name.trim() : null,
    description: body.description ? body.description.trim() : '',
    icon: normalizeLucideIconName(body.icon ? body.icon.trim() : ''),
    status: body.status
});
