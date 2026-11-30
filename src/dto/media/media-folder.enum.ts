export enum MediaFolder {
	PRODUCTS = 'products',
	BANNERS = 'banners',
	SLIDES = 'slides',
	BLOG = 'blog',
	BRANDING = 'branding',
	USERS = 'users',
	GENERAL = 'general',
}

export const CLOUDINARY_ROOT_FOLDER = 'armoniq';

export function getCloudinaryFolder(
	folder: MediaFolder | string = MediaFolder.PRODUCTS,
): string {
	if (folder.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)) {
		return folder;
	}
	return `${CLOUDINARY_ROOT_FOLDER}/${folder}`;
}
