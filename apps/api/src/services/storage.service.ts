import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

cloudinary.config({ cloudinary_url: env.CLOUDINARY_URL });

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export const storageService = {
  async uploadProductImage(base64DataUrl: string, folder: string): Promise<string> {
    if (base64DataUrl.length * 0.75 > MAX_FILE_SIZE) {
      throw new Error('Image too large — maximum 5MB');
    }
    const result = await cloudinary.uploader.upload(base64DataUrl, {
      folder: `shopnova/products/${folder}`,
      transformation: [
        { width: 800, height: 800, crop: 'fill', gravity: 'auto' },
        { quality: 'auto:good', fetch_format: 'auto' },
      ],
    });
    return result.secure_url;
  },

  async uploadAvatar(base64DataUrl: string, userId: string): Promise<string> {
    const result = await cloudinary.uploader.upload(base64DataUrl, {
      folder: 'shopnova/avatars',
      public_id: userId,
      overwrite: true,
      transformation: [{ width: 200, height: 200, crop: 'fill', gravity: 'face' }],
    });
    return result.secure_url;
  },

  async deleteByUrl(url: string): Promise<void> {
    const parts = url.split('/');
    const file = parts[parts.length - 1]?.split('.')[0];
    const folder = parts.slice(-3, -1).join('/');
    if (file && folder) await cloudinary.uploader.destroy(`${folder}/${file}`);
  },
};
