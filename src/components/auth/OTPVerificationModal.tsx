/**
 * Professional OTP Verification Modal Component
 * Advanced UI for secure OTP verification with rate limiting
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import {
    validateOTP,
    getOTPState,
    clearOTP,
    generateSecureOTP,
    storeOTP,
    OTPState
} from '@/lib/otp';
import { sendOTPEmail } from '@/lib/emailjs-service';
import { useToast } from '@/hooks/use-toast';
import { Shield, Clock, RefreshCw, CheckCircle2, AlertCircle, Loader2, Mail, Ban } from 'lucide-react';

interface OTPVerificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onVerified: () => void;
    email: string;
    userName?: string;
}

export const OTPVerificationModal = ({
    isOpen,
    onClose,
    onVerified,
    email,
    userName = 'User'
}: OTPVerificationModalProps) => {
    const { toast } = useToast();
    const [otp, setOtp] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [isResending, setIsResending] = useState(false);

    // State for UI management
    const [otpState, setOtpState] = useState<OTPState>({
        canResend: true,
        timeRemaining: null,
        isBlocked: false,
        blockTimeRemaining: null,
        attempts: 0
    });

    // Update OTP state every second
    useEffect(() => {
        if (!isOpen) return;

        // Initial check
        setOtpState(getOTPState(email));

        const interval = setInterval(() => {
            setOtpState(getOTPState(email));
        }, 1000);

        return () => clearInterval(interval);
    }, [isOpen, email]);

    const verifyingRef = useRef(false);

    // Handle OTP verification
    const handleVerify = useCallback(async () => {
        if (verifyingRef.current) return;

        if (otp.length !== 6) {
            toast({
                title: 'Invalid OTP',
                description: 'Please enter the complete 6-digit code.',
                variant: 'destructive'
            });
            return;
        }

        verifyingRef.current = true;
        setIsVerifying(true);

        try {
            const result = validateOTP(email, otp);

            if (result.valid) {
                toast({
                    title: 'Verification Successful',
                    description: 'Your email has been verified!',
                    className: 'bg-green-950/90 border-green-500/50 text-white'
                });
                setOtp(''); // Clear OTP to prevent re-triggering via useEffect
                onVerified();
            } else {
                verifyingRef.current = false; // Allow retry if failed
                toast({
                    title: 'Verification Failed',
                    description: result.message,
                    variant: 'destructive'
                });
                setOtp('');
            }
        } catch (error) {
            verifyingRef.current = false; // Allow retry on error
            toast({
                title: 'Verification Error',
                description: 'An error occurred. Please try again.',
                variant: 'destructive'
            });
        } finally {
            if (!verifyingRef.current) {
                setIsVerifying(false); // Only unset if we unlocked manually (failure case)
            } else {
                // If success, keep verifying true to prevent further interaction while parent handles redirect
                // But generally clean up
                setIsVerifying(false);
                verifyingRef.current = false;
            }
        }
    }, [otp, email, toast, onVerified]);

    // Handle resend OTP
    const handleResend = useCallback(async () => {
        if (!otpState.canResend || isResending) return;

        setIsResending(true);

        try {
            // Generate new OTP
            const newOTP = generateSecureOTP();

            // Store it (handles rate limiting logic)
            const result = storeOTP(email, newOTP);

            if (!result.success) {
                // Blocked or error
                toast({
                    title: 'Limit Reached',
                    description: result.message || 'Cannot resend OTP at this time.',
                    variant: 'destructive'
                });
                // State loop will auto-update UI to blocked state
            } else {
                // Success - Send email
                await sendOTPEmail({
                    userEmail: email,
                    otp: newOTP,
                    expiresAt: result.expiresAt,
                    userName
                });

                toast({
                    title: 'OTP Resent',
                    description: 'A new verification code has been sent to your email.',
                    className: 'bg-cyan-950/90 border-cyan-500/50 text-white'
                });
            }

            setOtp('');
        } catch (error) {
            toast({
                title: 'Resend Failed',
                description: 'Failed to resend OTP. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsResending(false);
        }
    }, [email, userName, otpState.canResend, isResending, toast]);

    // Auto-verify when OTP is complete
    useEffect(() => {
        if (otp.length === 6 && !isVerifying) {
            handleVerify();
        }
    }, [otp, isVerifying, handleVerify]);

    const handleClose = () => {
        setOtp('');
        setIsVerifying(false);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[480px] bg-[#0a0a0a] border border-white/10 text-white overflow-hidden">
                {/* Animated background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/20 via-transparent to-blue-950/20 opacity-50" />
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-75" />

                <div className="relative z-10">
                    <DialogHeader className="space-y-4">
                        {/* Icon */}
                        <div className="mx-auto w-16 h-16 rounded-2xl bg-cyan-950/30 border border-cyan-500/20 flex items-center justify-center relative group">
                            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                            <Shield className="w-8 h-8 text-cyan-400 relative z-10" />
                        </div>

                        <DialogTitle className="text-2xl font-bold text-center tracking-tight">
                            Verify Your Email
                        </DialogTitle>
                        <DialogDescription className="text-center text-zinc-400">
                            We've sent a 6-digit verification code to
                            <span className="flex items-center justify-center gap-2 mt-2">
                                <Mail className="w-4 h-4 text-cyan-400" />
                                <span className="font-medium text-cyan-400">{email}</span>
                            </span>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-8 space-y-6">
                        {/* OTP Input */}
                        <div className="flex justify-center">
                            <InputOTP
                                maxLength={6}
                                value={otp}
                                onChange={setOtp}
                                disabled={isVerifying || otpState.isBlocked}
                            >
                                <InputOTPGroup className="gap-2">
                                    {[0, 1, 2, 3, 4, 5].map((index) => (
                                        <InputOTPSlot
                                            key={index}
                                            index={index}
                                            className="w-12 h-14 text-xl font-bold bg-zinc-900/50 border-white/10 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 transition-all text-white"
                                        />
                                    ))}
                                </InputOTPGroup>
                            </InputOTP>
                        </div>

                        {/* Status Messages */}
                        <div className="space-y-3">
                            {/* Normal Timer */}
                            {otpState.timeRemaining && !otpState.isBlocked && (
                                <div className="flex items-center justify-center gap-2 text-sm text-zinc-400">
                                    <Clock className="w-4 h-4 text-cyan-400" />
                                    <span>
                                        Valid for{' '}
                                        <span className="font-mono font-semibold text-cyan-400">
                                            {String(otpState.timeRemaining.minutes).padStart(2, '0')}:
                                            {String(otpState.timeRemaining.seconds).padStart(2, '0')}
                                        </span>
                                    </span>
                                </div>
                            )}

                            {/* Blocked Timer */}
                            {otpState.isBlocked && otpState.blockTimeRemaining && (
                                <div className="flex items-center justify-center gap-2 text-sm text-red-400 bg-red-950/20 py-2 rounded-md border border-red-500/20">
                                    <Ban className="w-4 h-4" />
                                    <span>
                                        Please wait{' '}
                                        <span className="font-mono font-bold">
                                            {String(otpState.blockTimeRemaining.minutes).padStart(2, '0')}:
                                            {String(otpState.blockTimeRemaining.seconds).padStart(2, '0')}
                                        </span>
                                        {' '}before retrying
                                    </span>
                                </div>
                            )}

                            {/* Expired message */}
                            {!otpState.timeRemaining && !otpState.isBlocked && !otpState.canResend && (
                                <div className="flex items-center justify-center gap-2 text-sm text-zinc-500">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Syncing...</span>
                                </div>
                            )}

                            {/* Check expired but not blocked and can resend */}
                            {otpState.canResend && !otpState.timeRemaining && !otpState.isBlocked && (
                                <div className="flex items-center justify-center gap-2 text-sm text-amber-400">
                                    <AlertCircle className="w-4 h-4" />
                                    <span>Code expired</span>
                                </div>
                            )}

                            {/* Verify Button */}
                            <Button
                                onClick={handleVerify}
                                disabled={otp.length !== 6 || isVerifying || otpState.isBlocked || (!otpState.timeRemaining && !otpState.isBlocked)}
                                className="w-full h-11 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold transition-all shadow-[0_0_20px_-5px_rgba(6,182,212,0.5)] hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.7)] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isVerifying ? (
                                    <span className="flex items-center gap-2">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Verifying...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" />
                                        Verify Code
                                    </span>
                                )}
                            </Button>
                        </div>

                        {/* Resend Section */}
                        <div className="pt-4 border-t border-white/5">
                            <div className="text-center space-y-3">
                                <p className="text-sm text-zinc-400">Didn't receive the code?</p>
                                <Button
                                    variant="outline"
                                    onClick={handleResend}
                                    disabled={!otpState.canResend || isResending}
                                    className="w-full h-10 bg-zinc-900/50 border-white/10 hover:bg-zinc-800 hover:border-cyan-500/50 text-zinc-300 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isResending ? (
                                        <span className="flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Sending...
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-2">
                                            <RefreshCw className={`w-4 h-4 ${!otpState.canResend ? 'opacity-50' : ''}`} />
                                            {otpState.canResend ? "Resend Code" : `Resend Available in ${String(otpState.timeRemaining?.minutes || 0).padStart(2, '0')}:${String(otpState.timeRemaining?.seconds || 0).padStart(2, '0')}`}
                                        </span>
                                    )}
                                </Button>
                                {!otpState.isBlocked && (
                                    <p className="text-[10px] text-zinc-500 uppercase tracking-wider">
                                        {Math.max(0, 2 - otpState.attempts)} Retries Remaining
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Security Notice */}
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900/30 border border-yellow-500/20">
                            <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-zinc-400 leading-relaxed">
                                <span className="font-semibold text-yellow-400">Security Notice:</span> Never share
                                this code with anyone. ChillThrive will never ask for your verification code.
                            </p>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

