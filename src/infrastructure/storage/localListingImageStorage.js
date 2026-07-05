import fs from 'fs';
import path from 'path';

const removeFileIfExists = (absolutePath) => {
    if (fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
    }
};

export const localListingImageStorage = {
    removeListingImages(images = []) {
        images.forEach((image) => {
            removeFileIfExists(path.join(process.cwd(), 'public', image.path));
        });
    },

    removeUploadedFiles(files = []) {
        files.forEach((file) => {
            removeFileIfExists(file.path);
        });
    },

    removeStoredImage(image) {
        if (!image?.path) return;
        removeFileIfExists(path.join(process.cwd(), 'public', image.path));
    },

    toListingImages(files = []) {
        return files.map((file) => ({
            path: `/uploads/listings/${file.filename}`,
            filename: file.filename,
            isApproved: false,
            uploadedAt: new Date()
        }));
    }
};
