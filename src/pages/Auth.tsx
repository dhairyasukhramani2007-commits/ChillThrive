import { useState, useEffect, useRef } from "react";
import { callSecureAction } from "@/lib/secure-api";
import { useNavigate, Link } from "react-router-dom";
// Firebase Imports
import { auth } from "@/integrations/firebase/client";
import {
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
  fetchSignInMethodsForEmail,
  User,
  getAdditionalUserInfo
} from "firebase/auth";

// Supabase Import for Data Sync
import { supabase } from "@/integrations/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import Autoplay from "embla-carousel-autoplay";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import {
  Eye,
  EyeOff,
  Snowflake,
  Loader2,
  Mail,
  Shield,
  Activity,
  Wind,
  Zap
} from "lucide-react";
import { z } from "zod";

// OTP Verification Imports
import { generateSecureOTP, storeOTP } from "@/lib/otp";
import { sendOTPEmail, isEmailJSConfigured, sendWelcomeEmail } from "@/lib/emailjs-service";
import { OTPVerificationModal } from "@/components/auth/OTPVerificationModal";

// --- Validation Schemas ---
const emailSchema = z.string().email("Please enter a valid email address");
const passwordSchema = z.string().min(6, "Password must be at least 6 characters");

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  // --- State ---
  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");
  const [formHeight, setFormHeight] = useState("auto");
  const formRef = useRef<HTMLDivElement>(null);

  // Form States
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // OTP Verification States
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [pendingCredentials, setPendingCredentials] = useState<{
    email: string;
    password: string;
    fullName: string;
  } | null>(null);

  // Update form height for smooth transitions
  useEffect(() => {
    if (formRef.current) {
      setFormHeight(`${formRef.current.scrollHeight} px`);
    }
  }, [activeTab, errors]);

  // --- Initial Session Check (Firebase) ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Fire and forget sync to avoid blocking navigation
        syncUserToSupabase(user);
        navigate("/");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Parallax Logic
  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    const x = (clientX / innerWidth - 0.5) * 15;
    const y = (clientY / innerHeight - 0.5) * 15;
    setMousePosition({ x, y });
  };

  // --- Sync Firebase User to Supabase Profiles ---
  // --- Sync Firebase User to Supabase Profiles ---
  const syncUserToSupabase = async (firebaseUser: User) => {
    try {
      if (!firebaseUser.email) return;

      // Securely sync via Edge Function (verifies ID token)
      await callSecureAction('sync_profile', {
        fullName: firebaseUser.displayName || fullName || 'User',
        avatarUrl: firebaseUser.photoURL || null
      });

    } catch (err: any) {
      console.error("Supabase Sync Failed:", err);
    }
  };


  // --- Handlers ---
  const validateForm = (type: "signin" | "signup") => {
    const newErrors: Record<string, string> = {};
    const emailRes = emailSchema.safeParse(email);
    if (!emailRes.success) newErrors.email = emailRes.error.errors[0].message;
    const passRes = passwordSchema.safeParse(password);
    if (!passRes.success) newErrors.password = passRes.error.errors[0].message;

    if (type === "signup") {
      if (!fullName.trim()) newErrors.fullName = "Full Name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Send OTP for email verification
  const sendOTP = async (userEmail: string, userName: string) => {
    try {
      // Check if EmailJS is configured
      if (!isEmailJSConfigured()) {
        throw new Error('Email service is not configured. Please contact support.');
      }

      // Generate secure OTP
      const otp = generateSecureOTP();
      const result = storeOTP(userEmail, otp);

      if (!result.success) {
        throw new Error(result.message || 'Unable to send OTP at this time.');
      }

      // Send OTP via EmailJS
      await sendOTPEmail({
        userEmail,
        otp,
        expiresAt: result.expiresAt,
        userName
      });

      return true;
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      throw error;
    }
  };

  // Handle OTP verification success
  const handleOTPVerified = async () => {
    if (!pendingCredentials) return;

    setShowOTPModal(false);
    setIsLoading(true);

    try {
      // Double-check email doesn't exist (race condition safety)
      const signInMethods = await fetchSignInMethodsForEmail(auth, pendingCredentials.email);

      if (signInMethods.length > 0) {
        // Email was registered between initial check and OTP verification
        throw new Error('This email was recently registered by another session. Please sign in instead.');
      }

      // Create Firebase user after OTP verification
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        pendingCredentials.email,
        pendingCredentials.password
      );

      // Update profile name
      await updateProfile(userCredential.user, {
        displayName: pendingCredentials.fullName
      });

      // Sync to Supabase
      syncUserToSupabase(userCredential.user);

      // Send Welcome Email
      sendWelcomeEmail(pendingCredentials.email, pendingCredentials.fullName).catch(console.error);

      toast({
        title: "Account Created Successfully",
        description: "Welcome to Chill Thrive! Your email has been verified.",
        className: 'bg-green-950/90 border-green-500/50 text-white'
      });

      // Clear pending credentials
      setPendingCredentials(null);

      // onAuthStateChanged will handle redirect
    } catch (error: any) {
      console.error('Account creation error:', error);

      // Close OTP modal on error
      setShowOTPModal(false);
      setPendingCredentials(null);

      let message = "Failed to create account. Please try again.";
      let title = "Account Creation Failed";

      if (error.code === 'auth/email-already-in-use' || error.message?.includes('already registered')) {
        title = "Email Already Registered";
        message = "This email is already registered. Please use the Sign In tab to access your account.";
      }

      toast({
        title,
        description: message,
        variant: "destructive",
        duration: 5000 // Show longer for important messages
      });

      setIsLoading(false);

      // If email already in use, switch to sign-in tab after a moment
      if (error.code === 'auth/email-already-in-use' || error.message?.includes('already registered')) {
        setTimeout(() => {
          setActiveTab('signin');
        }, 2000);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      // Check if new user and send welcome email
      const details = getAdditionalUserInfo(result);
      if (details?.isNewUser && result.user.email) {
        sendWelcomeEmail(result.user.email, result.user.displayName || 'ChillThrive Member');
      }

      // Sync happens in onAuthStateChanged, but we can do it here too for speed
      syncUserToSupabase(result.user);
    } catch (error: any) {
      toast({ title: "Google Sign In Failed", description: error.message, variant: "destructive" });
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(activeTab)) return;

    setIsLoading(true);
    try {
      if (activeTab === "signup") {
        // For manual sign-up, check if user exists FIRST, then send OTP
        try {
          // Check Supabase profiles (bypasses Firebase enumeration protection)
          const { data: emailExists } = await (supabase as any).rpc('check_email_exists', {
            p_email: email
          });

          // Also try Firebase check as backup (though often restricted)
          let firebaseExists = false;
          try {
            const methods = await fetchSignInMethodsForEmail(auth, email);
            if (methods && methods.length > 0) firebaseExists = true;
          } catch (e) {
            // Ignore Firebase check errors
          }

          if (emailExists || firebaseExists) {
            // Potential duplicate. Verify if it's a "Zombie" (Supabase only) or Real (Firebase + Supabase)
            let isZombie = false;

            if (emailExists && !firebaseExists) {
              try {
                // Probe with a dummy password
                await signInWithEmailAndPassword(auth, email, "probing_check_!@#");
              } catch (e: any) {
                if (e.code === 'auth/user-not-found') {
                  // User is GONE from Firebase. Allow recreation.
                  isZombie = true;
                }
              }
            }

            if (!isZombie) {
              // User already exists - don't send OTP
              toast({
                title: "Account Already Exists",
                description: "This email is already registered. Redirecting to login...",
                className: 'bg-amber-950/90 border-amber-500/50 text-white'
              });

              // Switch to sign in tab automatically
              setTimeout(() => {
                setActiveTab("signin");
                setPassword("");
              }, 1500);

              setIsLoading(false);
              return; // STOP execution
            }
          }

          // User doesn't exist - proceed with OTP verification
          await sendOTP(email, fullName);

          // Store credentials temporarily
          setPendingCredentials({
            email,
            password,
            fullName
          });

          // Show OTP modal
          setShowOTPModal(true);
          setIsLoading(false);

          toast({
            title: "Verification Code Sent",
            description: `A 6-digit code has been sent to ${email}.`,
            className: 'bg-cyan-950/90 border-cyan-500/50 text-white'
          });
        } catch (error: any) {
          throw new Error(error.message || 'Failed to send verification code.');
        }
      } else {
        // Sign In - No OTP required
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        syncUserToSupabase(userCredential.user);
      }
      // onAuthStateChanged will handle redirect
    } catch (error: any) {
      console.error("Auth Error:", error);

      let message = "Authentication failed. Please try again.";
      let title = "Authentication Error";

      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        message = "Invalid email or password.";
      } else if (error.code === 'auth/email-already-in-use') {
        message = "This email is already registered.";
        title = "Account Exists";
      } else if (error.code === 'auth/too-many-requests') {
        message = "Too many attempts. Please try again later.";
      } else if (error.message) {
        message = error.message;
      }

      toast({ title, description: message, variant: "destructive" });
      setIsLoading(false);
    }
  };

  const features = [
    {
      title: "Cold Exposure Protocols",
      description: "Guided sessions tailored to your physiology for maximum metabolic efficiency.",
      icon: Snowflake
    },
    {
      title: "Bio-Metric Recovery",
      description: "Real-time HRV and sleep analysis to optimize your training readiness.",
      icon: Activity
    },
    {
      title: "Breathwork Mastery",
      description: "Ancient techniques meeting modern science to control your autonomic nervous system.",
      icon: Wind
    },
    {
      title: "Elite Community",
      description: "Connect with high-performers dedicated to pushing human potential.",
      icon: Zap
    }
  ];

  return (
    <div
      className="min-h-screen w-full flex bg-black text-white overflow-hidden relative selection:bg-cyan-500/30 selection:text-cyan-100 font-sans"
      onMouseMove={handleMouseMove}
    >


      {/* --- Global Background Effects --- */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-black to-black opacity-80" />
        <div
          className="absolute -top-[20%] -right-[10%] w-[80vw] h-[80vw] rounded-full bg-cyan-900/20 blur-[150px] animate-pulse transition-transform duration-1000"
          style={{ transform: `translate(${mousePosition.x * -1}px, ${mousePosition.y * -1}px)` }}
        />
        <div
          className="absolute top-[40%] -left-[20%] w-[60vw] h-[60vw] rounded-full bg-blue-900/10 blur-[150px] animate-pulse transition-transform duration-1000 delay-75"
          style={{ transform: `translate(${mousePosition.x * 0.5}px, ${mousePosition.y * 0.5}px)` }}
        />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] mix-blend-overlay" />
      </div>

      {/* --- Left Panel (Brand Experience) --- */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col justify-between p-16 z-10 border-r border-white/5 backdrop-blur-sm">
        <div className="absolute inset-0 bg-transparent overflow-hidden">
          <div
            className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:100px_100px] opacity-30"
            style={{ transform: `translate(${mousePosition.x * 0.5}px, ${mousePosition.y * 0.5}px)` }}
          />
        </div>

        <div className="relative animate-fade-in group w-fit">
          <Link to="/" className="flex items-center gap-4">
            <div className="w-12 h-12 relative flex items-center justify-center">
              <div className="absolute inset-0 bg-cyan-500/20 rounded-xl rotate-6 group-hover:rotate-12 transition-transform duration-500 blur-sm" />
              <div className="absolute inset-0 bg-cyan-500/20 rounded-xl -rotate-3 group-hover:-rotate-6 transition-transform duration-500 blur-sm" />
              <div className="relative w-full h-full bg-black/40 backdrop-blur-md border border-white/10 rounded-xl flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <Snowflake className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold tracking-tighter text-white">CHILL<span className="text-cyan-400">THRIVE</span></span>
              <span className="text-[10px] tracking-[0.2em] text-zinc-400 uppercase font-medium">Recovery & Performance</span>
            </div>
          </Link>
        </div>

        <div className="relative max-w-xl space-y-16 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <div className="space-y-6">
            <h1 className="text-7xl font-bold tracking-tighter text-white leading-[0.9]">
              <span className="block text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60">Forge</span>
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 bg-[length:200%_auto] animate-gradient">Resilience.</span>
            </h1>
            <p className="text-xl text-zinc-400 max-w-md font-light leading-relaxed">
              Join the elite community using thermal stress to unlock biological potential.
            </p>
          </div>

          <Carousel plugins={[Autoplay({ delay: 4000 })]} className="w-full">
            <CarouselContent>
              {features.map((f, i) => (
                <CarouselItem key={i} className="basis-full">
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-transparent border border-white/10 backdrop-blur-md">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/20 text-cyan-400">
                        <f.icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
                        <p className="text-sm text-zinc-400 leading-relaxed">{f.description}</p>
                      </div>
                    </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>

        <div className="relative text-xs font-medium text-zinc-600 flex items-center gap-6 uppercase tracking-wider">
          <span>© 2024 Chill Thrive Inc</span>
          <span className="w-1 h-1 rounded-full bg-zinc-700" />
          <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors">Privacy</Link>
          <Link to="/terms" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors">Terms</Link>
        </div>
      </div>

      {/* --- Right Panel (Auth Form) --- */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-4 sm:p-12 relative z-20">
        <Link to="/" className="lg:hidden absolute top-8 left-8 flex items-center gap-2 z-50">
          <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/10 backdrop-blur-md flex items-center justify-center">
            <Snowflake className="w-5 h-5 text-cyan-400" />
          </div>
        </Link>

        <div className="w-full max-w-[420px] relative animate-fade-in group perspective-1000">
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500/20 to-blue-600/20 rounded-[2rem] blur-2xl opacity-50 group-hover:opacity-75 transition-opacity duration-1000" />

          <div className="relative bg-[#0a0a0a]/80 backdrop-blur-xl border border-white/10 rounded-[1.5rem] p-8 sm:p-10 shadow-2xl overflow-hidden ring-1 ring-white/5">
            <div
              className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
            />

            <div className="text-center space-y-2 mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {activeTab === 'signin' ? 'Welcome Back' : 'Start Your Journey'}
              </h2>
              <div className="flex items-center justify-center gap-2 text-sm text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                <span>System Operational</span>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={(v: string) => setActiveTab(v as any)} className="w-full mb-8">
              <TabsList className="grid w-full grid-cols-2 p-1 bg-zinc-900/80 rounded-xl border border-white/5">
                <TabsTrigger
                  value="signin"
                  className="rounded-lg text-xs font-semibold uppercase tracking-wider py-2.5 data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="rounded-lg text-xs font-semibold uppercase tracking-wider py-2.5 data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all"
                >
                  Sign Up
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div
              ref={formRef}
              className="transition-all duration-300 ease-in-out overflow-hidden"
              style={{ height: formHeight }}
            >
              <form onSubmit={handleEmailAuth} className="space-y-5 pb-8 px-1">
                {activeTab === 'signup' && (
                  <div className="space-y-1.5 animate-in slide-in-from-bottom-2 duration-300 fade-in">
                    <Label htmlFor="fullName" className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 ml-1">Full Name</Label>
                    <div className="relative group/field">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <div className="h-2 w-2 rounded-full border border-zinc-500 group-focus-within/field:border-cyan-400 group-focus-within/field:bg-cyan-400 transition-colors" />
                      </div>
                      <Input
                        id="fullName"
                        placeholder="John Doe"
                        className="pl-8 bg-zinc-900/50 border-white/10 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 h-10 transition-all font-medium text-white placeholder:text-zinc-600"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                    {errors.fullName && <p className="text-xs text-red-400 ml-1">{errors.fullName}</p>}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 ml-1">Email Access</Label>
                  <div className="relative group/field">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-3.5 w-3.5 text-zinc-500 group-focus-within/field:text-cyan-400 transition-colors" />
                    </div>
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@example.com"
                      className="pl-9 bg-zinc-900/50 border-white/10 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 h-10 transition-all font-medium text-white placeholder:text-zinc-600"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="h-px w-0 bg-cyan-500 transition-all duration-500 ease-out group-focus-within:w-full" />
                  {errors.email && <p className="text-xs text-red-400 ml-1">{errors.email}</p>}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between ml-1">
                    <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Passcode</Label>
                    {activeTab === 'signin' && (
                      <Link to="#" className="text-[10px] text-cyan-500 hover:text-cyan-300 transition-colors">FORGOT?</Link>
                    )}
                  </div>
                  <div className="relative group/field">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Shield className="h-3.5 w-3.5 text-zinc-500 group-focus-within/field:text-cyan-400 transition-colors" />
                    </div>
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      className="pl-9 pr-10 bg-zinc-900/50 border-white/10 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 h-10 transition-all font-medium text-white placeholder:text-zinc-600"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-400 ml-1">{errors.password}</p>}
                </div>

                <Button
                  className="w-full h-11 mt-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-bold tracking-wide uppercase transition-all duration-300 shadow-[0_0_20px_-5px_rgba(6,182,212,0.5)] hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.7)] active:scale-[0.98]"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    activeTab === 'signin' ? "Authenticate" : "Initialize Account"
                  )}
                </Button>
              </form>
            </div>

            <div className="mt-8">
              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest"><span className="bg-[#0a0a0a] px-3 text-zinc-600">Encrypted Social Login</span></div>
              </div>

              <Button
                variant="outline"
                type="button"
                className="h-11 w-full gap-3 bg-zinc-900/50 border-white/10 hover:bg-zinc-800 hover:border-white/20 text-zinc-300 hover:text-white transition-all shadow-none group"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
              >
                <span className="flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 opacity-70 group-hover:opacity-100 transition-opacity grayscale group-hover:grayscale-0" aria-hidden="true"><g fill="none"><path d="M24 12.265c0-.886-.092-1.707-.235-2.51H12.21v4.717h6.632c-.328 1.638-1.18 2.949-2.457 3.824v3.13h4.008c2.327-2.14 3.65-5.323 3.65-8.995z" fill="#4285F4" /><path d="M12.21 24c3.24 0 5.968-1.07 7.968-2.905l-4.009-3.13c-1.111.727-2.531 1.155-3.96 1.155-3.033 0-5.637-2.031-6.568-4.834H1.67v3.064C3.702 21.289 7.72 24 12.21 24z" fill="#34A853" /><path d="M5.642 14.12A7.368 7.368 0 0 1 5.368 12c0-.734.127-1.441.352-2.12L1.67 6.816A11.956 11.956 0 0 0 0 12c0 1.93.468 3.75 1.282 5.344l3.968-3.065z" fill="#FBBC05" /><path d="M12.21 4.757c1.71 0 3.268.614 4.542 1.742l3.298-3.297C17.962 1.28 15.286 0 12.21 0 7.72 0 3.702 2.711 1.67 6.816l4.05 3.224c.931-2.963 3.535-4.996 6.568-4.996z" fill="#EA4335" /></g></svg>
                  Google Workspace
                </span>
              </Button>
            </div>
          </div>

          <p className="text-center text-[10px] text-zinc-600 mt-8 max-w-xs mx-auto">
            By accessing the system you agree to our <Link to="/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-400">Terms</Link> and <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-400">Privacy Protocol</Link>.
          </p>
        </div>
      </div>

      {/* OTP Verification Modal */}
      <OTPVerificationModal
        isOpen={showOTPModal}
        onClose={() => {
          setShowOTPModal(false);
          setPendingCredentials(null);
          setIsLoading(false);
        }}
        onVerified={handleOTPVerified}
        email={pendingCredentials?.email || ''}
        userName={pendingCredentials?.fullName}
      />
    </div>
  );
};

export default Auth;
