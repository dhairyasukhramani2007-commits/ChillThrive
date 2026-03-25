/**
 * Image Optimization Utility
 * 
 * This utility provides functions to optimize images before uploading:
 * - Compress images to reduce file size
 * - Convert to WebP format for better compression
 * - Resize images to appropriate dimensions
 * - Generate thumbnails
 */

export interface ImageOptimizationOptions {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number; // 0-1
    format?: 'webp' | 'jpeg' | 'png';
}

/**
 * Optimizes an image file by compressing and optionally resizing it
 */
export async function optimizeImage(
    file: File,
    options: ImageOptimizationOptions = {}
): Promise<Blob> {
    const {
        maxWidth = 1920,
        maxHeight = 1080,
        quality = 0.85,
        format = 'webp'
    } = options;

    return new Promise((resolve, reject) => {
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            reject(new Error('Could not get canvas context'));
            return;
        }

        img.onload = () => {
            // Calculate new dimensions while maintaining aspect ratio
            let { width, height } = img;

            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }

            if (height > maxHeight) {
                width = (width * maxHeight) / height;
                height = maxHeight;
            }

            // Set canvas size
            canvas.width = width;
            canvas.height = height;

            // Draw image on canvas
            ctx.drawImage(img, 0, 0, width, height);

            // Convert to blob with optimization
            canvas.toBlob(
                (blob) => {
                    if (blob) {
                        resolve(blob);
                    } else {
                        reject(new Error('Failed to create blob'));
                    }
                },
                `image/${format}`,
                quality
            );
        };

        img.onerror = () => {
            reject(new Error('Failed to load image'));
        };

        // Load the image
        img.src = URL.createObjectURL(file);
    });
}

/**
 * Generate a thumbnail from an image file
 */
export async function generateThumbnail(
    file: File,
    size: number = 300
): Promise<Blob> {
    return optimizeImage(file, {
        maxWidth: size,
        maxHeight: size,
        quality: 0.8,
        format: 'webp'
    });
}

/**
 * Get optimized image dimensions based on file size
 */
export function getOptimalDimensions(fileSize: number): ImageOptimizationOptions {
    // Adjust dimensions based on original file size
    if (fileSize > 5 * 1024 * 1024) { // > 5MB
        return { maxWidth: 1600, maxHeight: 900, quality: 0.75 };
    } else if (fileSize > 2 * 1024 * 1024) { // > 2MB
        return { maxWidth: 1920, maxHeight: 1080, quality: 0.80 };
    } else {
        return { maxWidth: 1920, maxHeight: 1080, quality: 0.85 };
    }
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Validate image file
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
        return { valid: false, error: 'Only JPEG, PNG, and WebP images are allowed' };
    }

    if (file.size > maxSize) {
        return { valid: false, error: 'File size must be less than 10MB' };
    }

    return { valid: true };
}

/**
 * Create an optimized image URL for Unsplash
 */
export function optimizeUnsplashUrl(url: string, width: number = 800, quality: number = 75): string {
    if (!url.includes('unsplash.com')) return url;

    // Remove existing parameters
    const baseUrl = url.split('?')[0];

    // Add optimization parameters
    return `${baseUrl}?w=${width}&q=${quality}&auto=format&fit=crop`;
}

/**
 * Preload critical images
 */
export function preloadImage(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = src;
    });
}

/**
 * Batch preload multiple images
 */
export async function preloadImages(urls: string[]): Promise<void[]> {
    return Promise.all(urls.map(url => preloadImage(url)));
}
