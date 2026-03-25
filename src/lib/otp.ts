/**
 * Secure OTP Generation and Validation Library
 * Provides cryptographically secure OTP generation with expiration and rate limiting
 */

export interface OTPData {
    otp: string | null;           // The current valid OTP (null if blocked or initial state)
    expiresAt: number;            // When the current OTP expires
    attempts: number;             // Number of regeneration attempts made in this cycle
    blockExpiresAt: number | null;// Timestamp when the 5-minute block expires
}

export interface OTPState {
    canResend: boolean;
    timeRemaining: { minutes: number; seconds: number } | null;
    isBlocked: boolean;
    blockTimeRemaining: { minutes: number; seconds: number } | null;
    attempts: number;
}

/**
 * Generates a cryptographically secure 6-digit OTP
 * @returns A 6-digit numeric OTP string
 */
export const generateSecureOTP = (): string => {
    // Use crypto.getRandomValues for cryptographically secure random numbers
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);

    // Generate a 6-digit OTP (100000-999999)
    const otp = (array[0] % 900000) + 100000;

    return otp.toString();
};

/**
 * Store OTP with expiration time and handle rate limiting
 * Rules:
 * - OTP expires in 2 minutes
 * - User can regenerate 2 times (Total 3 attempts including first)
 * - After limit, 5 minute block
 * 
 * @param email User's email address
 * @param otp The generated OTP
 * @returns Object containing expiration time and status
 */
export const storeOTP = (email: string, otp: string): { success: boolean; expiresAt: number; message?: string } => {
    const NOW = Date.now();
    const key = `otp_${email}`;
    const existingStr = sessionStorage.getItem(key);
    
    let data: OTPData = {
        otp: otp,
        expiresAt: NOW + (2 * 60 * 1000), // 2 minutes default
        attempts: 0,
        blockExpiresAt: null
    };

    if (existingStr) {
        const existing: OTPData = JSON.parse(existingStr);
        
        // Check if currently blocked
        if (existing.blockExpiresAt && existing.blockExpiresAt > NOW) {
            return { 
                success: false, 
                expiresAt: existing.blockExpiresAt, 
                message: 'Too many attempts. Please wait before trying again.' 
            };
        }

        // If previous cycle passed (block expired) or just expired OTP
        // We check attempts count.
        // If block just finished, reset attempts.
        if (existing.blockExpiresAt && existing.blockExpiresAt <= NOW) {
            data.attempts = 0; // Reset after block
        } else {
            // Continuation of current cycle
            data.attempts = existing.attempts + 1;
        }

        // Check if limit reached (Initial + 2 retries = 2 re-generations allowed)
        // attempts starts at 0. 
        // 0 -> 1st resend
        // 1 -> 2nd resend
        // 2 -> Limit reached -> Block
        if (data.attempts > 2) {
            const blockExpiresAt = NOW + (5 * 60 * 1000); // 5 minutes block
            data.otp = null; // No OTP during block
            data.expiresAt = 0;
            data.blockExpiresAt = blockExpiresAt;
            data.attempts = 0; // Will reset after block
            
            sessionStorage.setItem(key, JSON.stringify(data));
            
            return { 
                success: false, 
                expiresAt: blockExpiresAt, 
                message: 'Maximum attempts reached. Please wait 5 minutes.' 
            };
        }
    }

    // Save valid OTP
    sessionStorage.setItem(key, JSON.stringify(data));
    return { success: true, expiresAt: data.expiresAt };
};

/**
 * Retrieve stored OTP data regardless of expiration
 * @param email User's email address
 */
export const getStoredOTP = (email: string): OTPData | null => {
    const stored = sessionStorage.getItem(`otp_${email}`);
    if (!stored) return null;
    try {
        return JSON.parse(stored);
    } catch (error) {
        return null;
    }
};

/**
 * Validate user-entered OTP
 */
export const validateOTP = (
    email: string,
    enteredOTP: string
): { valid: boolean; message: string } => {
    const data = getStoredOTP(email);
    const NOW = Date.now();

    if (!data) {
        return { valid: false, message: 'OTP not found. Please request a new one.' };
    }

    if (data.blockExpiresAt && data.blockExpiresAt > NOW) {
        return { valid: false, message: 'Account temporarily blocked due to too many attempts.' };
    }

    if (!data.otp || (data.expiresAt < NOW)) {
        return { valid: false, message: 'OTP has expired. Please request a new one.' };
    }

    if (data.otp !== enteredOTP.trim()) {
        return { valid: false, message: 'Invalid OTP. Please check and try again.' };
    }

    // Success - Clear data
    sessionStorage.removeItem(`otp_${email}`);
    return { valid: true, message: 'OTP verified successfully!' };
};

/**
 * Clear OTP data for a specific email
 */
export const clearOTP = (email: string): void => {
    sessionStorage.removeItem(`otp_${email}`);
};

/**
 * Get current status of the OTP flow for UI updates
 * Calculates remaining time for OTP or Block
 */
export const getOTPState = (email: string): OTPState => {
    const data = getStoredOTP(email);
    const NOW = Date.now();
    
    // Default state: Can send fresh OTP
    if (!data) {
        return { 
            canResend: true, 
            timeRemaining: null, 
            isBlocked: false, 
            blockTimeRemaining: null,
            attempts: 0 
        };
    }

    // Check Block
    if (data.blockExpiresAt && data.blockExpiresAt > NOW) {
        const remaining = data.blockExpiresAt - NOW;
        return {
            canResend: false,
            timeRemaining: null,
            isBlocked: true,
            blockTimeRemaining: {
                minutes: Math.floor(remaining / 60000),
                seconds: Math.floor((remaining % 60000) / 1000)
            },
            attempts: data.attempts
        };
    }

    // Check OTP Expiry
    // If OTP exists and not expired -> Timer running, cannot resend
    if (data.otp && data.expiresAt > NOW) {
        const remaining = data.expiresAt - NOW;
        return {
            canResend: false, // Cannot resend while valid
            timeRemaining: {
                minutes: Math.floor(remaining / 60000),
                seconds: Math.floor((remaining % 60000) / 1000)
            },
            isBlocked: false,
            blockTimeRemaining: null,
            attempts: data.attempts
        };
    }

    // If OTP expired (or null) and not blocked -> Can resend immediately
    return { 
        canResend: true, 
        timeRemaining: null, 
        isBlocked: false, 
        blockTimeRemaining: null,
        attempts: data.attempts 
    };
};

/**
 * Helper to format expiration time string
 */
export const formatExpirationTime = (expiresAt: number): string => {
    return new Date(expiresAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};
