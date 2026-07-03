import * as LucideIcons from 'lucide-static';

const legacyIconMap = {
    'bi bi-book': 'book-open',
    'bi bi-journal-richtext': 'notebook-tabs',
    'bi bi-pencil-fill': 'pencil',
    'bi bi-backpack': 'backpack',
    'bi bi-calculator': 'calculator',
    'bi bi-mortarboard': 'graduation-cap',
    'bi bi-easel': 'palette',
    'bi bi-palette': 'palette',
    'bi bi-briefcase': 'briefcase-business',
    'bi bi-folder': 'folder',
    'bi bi-paperclip': 'paperclip',
    'bi bi-globe-americas': 'earth',
    'bi bi-translate': 'languages',
    'bi bi-clipboard-data': 'clipboard-list',
    'bi bi-file-earmark-music': 'music',
    'bi bi-virus': 'microscope',
    'bi bi-laptop': 'laptop',
    'bi bi-phone': 'smartphone',
    'bi bi-tablet': 'tablet',
    'bi bi-headphones': 'headphones',
    'bi bi-earbuds': 'bluetooth',
    'bi bi-speaker': 'speaker',
    'bi bi-display': 'monitor',
    'bi bi-mouse': 'mouse',
    'bi bi-keyboard': 'keyboard',
    'bi bi-camera': 'camera',
    'bi bi-webcam': 'webcam',
    'bi bi-printer': 'printer',
    'bi bi-smartwatch': 'watch',
    'bi bi-plug': 'plug',
    'bi bi-battery-charging': 'battery-charging',
    'bi bi-router': 'router',
    'bi bi-hdd': 'hard-drive',
    'bi bi-usb-drive': 'usb',
    'bi bi-cpu': 'cpu',
    'bi bi-robot': 'bot',
    'bi bi-drone': 'drone',
    'bi bi-sd-card': 'memory-stick',
    'bi bi-lamp': 'lamp',
    'bi bi-house-door': 'house',
    'bi bi-cup-hot': 'cup-soda',
    'bi bi-cup-straw': 'cup-soda',
    'bi bi-basket': 'shopping-basket',
    'bi bi-box-seam': 'archive',
    'bi bi-trash': 'trash-2',
    'bi bi-fan': 'fan',
    'bi bi-snow': 'snowflake',
    'bi bi-flower1': 'flower',
    'bi bi-alarm': 'alarm-clock',
    'bi bi-shop': 'microwave',
    'bi bi-key': 'key',
    'bi bi-layout-text-sidebar-reverse': 'library-big',
    'bi bi-check-square': 'bed-single',
    'bi bi-bucket': 'paint-bucket',
    'bi bi-tools': 'wrench',
    'bi bi-umbrella': 'umbrella',
    'bi bi-bicycle': 'bike',
    'bi bi-scooter': 'scooter',
    'bi bi-skateboard': 'footprints',
    'bi bi-car-front': 'car',
    'bi bi-bus-front': 'bus',
    'bi bi-ticket-perforated': 'ticket',
    'bi bi-train-front': 'train-front',
    'bi bi-airplane': 'plane',
    'bi bi-controller': 'gamepad-2',
    'bi bi-joystick': 'joystick',
    'bi bi-music-note-be': 'music',
    'bi bi-vinyl': 'album',
    'bi bi-dribbble': 'dumbbell',
    'bi bi-tencent-qq': 'trophy',
    'bi bi-camera-reels': 'clapperboard',
    'bi bi-dice-5': 'dice-5',
    'bi bi-suit-heart': 'heart-pulse',
    'bi bi-activity': 'activity',
    'bi bi-hammer': 'hammer',
    'bi bi-eyeglasses': 'glasses',
    'bi bi-sunglasses': 'glasses',
    'bi bi-watch': 'watch',
    'bi bi-gem': 'gem',
    'bi bi-handbag': 'handbag',
    'bi bi-backpack-fill': 'backpack',
    'bi bi-person': 'shirt',
    'bi bi-person-standing-dress': 'shirt',
    'bi bi-boot': 'footprints',
    'bi bi-thermometer-snow': 'shield',
    'bi bi-emoji-smile': 'smile',
    'bi bi-people': 'users',
    'bi bi-truck': 'truck',
    'bi bi-scissors': 'scissors',
    'bi bi-gift': 'gift',
    'bi bi-star': 'star',
    'bi bi-tags': 'tags',
    'bi bi-tag': 'tag',
    'bi bi-lightning-charge': 'zap',
    'bi bi-box': 'package',
    'bi bi-ticket': 'ticket',
    'bi bi-cash-coin': 'badge-dollar-sign'
};

const cleanIconName = (iconName) => {
    const mappedName = legacyIconMap[iconName] || iconName || 'tag';
    return String(mappedName).replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'tag';
};

const toExportName = (iconName) => {
    return iconName
        .split('-')
        .map((part) => part ? part[0].toUpperCase() + part.slice(1) : '')
        .join('');
};

export const normalizeLucideIconName = (iconName) => {
    const normalizedName = cleanIconName(iconName);
    return LucideIcons[toExportName(normalizedName)] ? normalizedName : 'tag';
};

const escapeAttribute = (value) => {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
};

const readIconSvg = (iconName) => {
    const normalizedName = normalizeLucideIconName(iconName);
    return LucideIcons[toExportName(normalizedName)] || LucideIcons.Tag;
};

export const renderLucideIcon = (iconName, className = '', size = 24) => {
    const safeClassName = escapeAttribute(className);
    const safeSize = Number(size) || 24;

    return readIconSvg(iconName)
        .replace('<svg', '<svg aria-hidden="true" focusable="false"')
        .replace(/class="([^"]*)"/, `class="$1 ${safeClassName}"`)
        .replace(/width="24"/, `width="${safeSize}"`)
        .replace(/height="24"/, `height="${safeSize}"`);
};

export const prepareIconPickerItems = (icons) => {
    return icons.map((icon) => ({
        ...icon,
        svg: renderLucideIcon(icon.icon, 'lucide-picker-icon', 32)
    }));
};
