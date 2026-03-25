/**
 * EmailJS Integration Service
 * Handles secure OTP email sending via EmailJS
 */

import emailjs from '@emailjs/browser';
import { formatExpirationTime } from './otp';

// EmailJS Configuration
// IMPORTANT: Replace these with your actual EmailJS credentials
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'YOUR_TEMPLATE_ID';
const EMAILJS_WELCOME_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_WELCOME_TEMPLATE_ID || 'YOUR_WELCOME_TEMPLATE_ID';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY';

// Initialize EmailJS
emailjs.init(EMAILJS_PUBLIC_KEY);

interface SendOTPEmailParams {
    userEmail: string;
    otp: string;
    expiresAt: number;
    userName?: string;
}

/**
 * Send OTP verification email via EmailJS
 * @param params Email parameters including OTP and expiration
 * @returns Promise resolving to success status
 */
export const sendOTPEmail = async (params: SendOTPEmailParams): Promise<boolean> => {
    const { userEmail, otp, expiresAt, userName = 'User' } = params;

    try {
        // Prepare template parameters for EmailJS
        const templateParams = {
            to_email: userEmail,
            to_name: userName,
            otp_code: otp,
            expiration_time: formatExpirationTime(expiresAt),
            app_name: 'ChillThrive',
            current_year: new Date().getFullYear(),
            // Additional security info
            valid_minutes: '2',
            security_notice: 'Never share this code with anyone. Please be cautious of phishing attempts and only enter this OTP on the official Chill Thrive website or app..'
        };

        // Send email via EmailJS
        const response = await emailjs.send(
            EMAILJS_SERVICE_ID,
            EMAILJS_TEMPLATE_ID,
            templateParams
        );

        // console.log('OTP Email sent successfully:', response.status);
        return response.status === 200;

    } catch (error) {
        console.error('Error sending OTP email:', error);
        throw new Error('Failed to send verification email. Please try again.');
    }
};

/**
 * Send Welcome email via EmailJS
 * @param userEmail Recipient email
 * @param userName Recipient name
 * @returns Promise resolving to success status
 */
export const sendWelcomeEmail = async (userEmail: string, userName: string): Promise<boolean> => {
    try {
        const templateParams = {
            to_email: userEmail,
            to_name: userName,
            app_name: 'ChillThrive',
            current_year: new Date().getFullYear(),
            login_url: window.location.origin
        };

        // Send email via EmailJS
        const response = await emailjs.send(
            EMAILJS_SERVICE_ID,
            EMAILJS_WELCOME_TEMPLATE_ID,
            templateParams
        );

        // console.log('Welcome Email sent successfully:', response.status);
        return response.status === 200;
    } catch (error) {
        console.error('Error sending Welcome email:', error);
        // We ensure this doesn't block the auth flow by catching silently here
        return false;
    }
};

/**
 * Validate EmailJS configuration
 * @returns True if all credentials are configured
 */
export const isEmailJSConfigured = (): boolean => {
    return (
        EMAILJS_SERVICE_ID !== 'YOUR_SERVICE_ID' &&
        EMAILJS_TEMPLATE_ID !== 'YOUR_TEMPLATE_ID' &&
        EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY'
    );
};

/**
 * Get EmailJS configuration instructions
 * @returns Instructions for setting up EmailJS
 */
export const getSetupInstructions = (): string => {
    return `
EmailJS Setup Instructions:

1. Create an account at https://www.emailjs.com/
2. Create an Email Service (Gmail, Outlook, etc.)
3. Create TWO Email Templates:
   
   Template A (OTP):
   - {{to_email}} - Recipient email
   - {{to_name}} - Recipient name
   - {{otp_code}} - The 6-digit OTP
   - {{expiration_time}} - When OTP expires
   - {{app_name}} - Application name
   - {{valid_minutes}} - OTP validity period
   - {{security_notice}} - Security warning message

   Template B (Welcome):
   - {{to_email}}
   - {{to_name}}
   - {{app_name}}
   - {{login_url}}
   
4. Add these to your .env file:
   VITE_EMAILJS_SERVICE_ID=your_service_id
   VITE_EMAILJS_TEMPLATE_ID=your_otp_template_id
   VITE_EMAILJS_WELCOME_TEMPLATE_ID=your_welcome_template_id
   VITE_EMAILJS_PUBLIC_KEY=your_public_key
  `.trim();
};
