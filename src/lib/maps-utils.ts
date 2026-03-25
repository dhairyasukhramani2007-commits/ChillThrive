// Helper function to extract coordinates from Google Maps URLs
// Supports multiple Google Maps URL formats

export const extractCoordinatesFromMapsUrl = (url: string): { lat: number; lng: number } | null => {
    if (!url || url.trim() === '') return null;
    
    try {
        // Pattern 1: ?q=lat,lng or &q=lat,lng
        const qPattern = /[?&]q=([-+]?[0-9]*\.?[0-9]+),([-+]?[0-9]*\.?[0-9]+)/;
        const qMatch = url.match(qPattern);
        if (qMatch) {
            const lat = parseFloat(qMatch[1]);
            const lng = parseFloat(qMatch[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }

        // Pattern 2: @lat,lng,zoom or @lat,lng/
        const atPattern = /@([-+]?[0-9]*\.?[0-9]+),([-+]?[0-9]*\.?[0-9]+)/;
        const atMatch = url.match(atPattern);
        if (atMatch) {
            const lat = parseFloat(atMatch[1]);
            const lng = parseFloat(atMatch[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }

        // Pattern 3: /place/.../@lat,lng
        const placePattern = /place\/[^/]+\/@([-+]?[0-9]*\.?[0-9]+),([-+]?[0-9]*\.?[0-9]+)/;
        const placeMatch = url.match(placePattern);
        if (placeMatch) {
            const lat = parseFloat(placeMatch[1]);
            const lng = parseFloat(placeMatch[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }

        // Pattern 4: center=lat,lng (common in search/embed results)
        const centerPattern = /[?&]center=([-+]?[0-9]*\.?[0-9]+)%2C([-+]?[0-9]*\.?[0-9]+)/;
        const centerMatch = url.match(centerPattern);
        if (centerMatch) {
            const lat = parseFloat(centerMatch[1]);
            const lng = parseFloat(centerMatch[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }

        // Pattern 5: ll=lat,lng
        const llPattern = /[?&]ll=([-+]?[0-9]*\.?[0-9]+),([-+]?[0-9]*\.?[0-9]+)/;
        const llMatch = url.match(llPattern);
        if (llMatch) {
            const lat = parseFloat(llMatch[1]);
            const lng = parseFloat(llMatch[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }

        // Pattern 6: Direct coordinates in URL path (must look like valid coords)
        // Handles comma followed by optional space, +, or %20
        const coordPattern = /([-+]?[0-9]*\.?[0-9]+),(?:\s|\+|%20)*([-+]?[0-9]*\.?[0-9]+)/;
        const coordMatch = url.match(coordPattern);
        if (coordMatch) {
            const lat = parseFloat(coordMatch[1]);
            const lng = parseFloat(coordMatch[2]);
            // Only accept if values look like valid coordinates and not just some ID
            if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                // Additional check: coordinates usually have decimals for precision
                if (coordMatch[1].includes('.') && coordMatch[2].includes('.')) {
                    return { lat, lng };
                }
            }
        }

        return null;
    } catch (error) {
        console.error('Error parsing Google Maps URL:', error);
        return null;
    }
};

export const isShortMapsUrl = (url: string): boolean => {
    return url.includes('goo.gl/maps') || url.includes('maps.app.goo.gl');
};

// Examples of supported URL formats:
// 1. https://maps.google.com/?q=21.1959,72.8302
// 2. https://www.google.com/maps/@21.1959,72.8302,15z
// 3. https://www.google.com/maps/place/ChillThrive/@21.1959,72.8302,17z
// 4. https://www.google.com/maps/search/?api=1&query=21.1959,72.8302
// 5. Embed links with center=21.191...%2C72.836...
