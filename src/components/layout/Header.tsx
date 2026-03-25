import { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { User, LogOut, LayoutDashboard, ChevronDown, Moon, Sun, ArrowUpRight, Calendar, Phone, Mail, Instagram, Facebook, Youtube, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { NotificationMenu } from "./NotificationMenu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/logo.png";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/events", label: "Events" },
  { href: "/gallery", label: "Gallery" },
  { href: "/awareness", label: "Learn" },
  { href: "/founder", label: "Our Story" },
  { href: "/contact", label: "Contact" },
];

const socialLinks = [
  { icon: Instagram, href: "https://www.instagram.com/chill.thrive/", color: "hover:text-pink-500" },
  { icon: Facebook, href: "#", color: "hover:text-blue-600" },
  { icon: Youtube, href: "#", color: "hover:text-red-600" },
];

// Pages with hero/dark backgrounds that need white text when not scrolled
const darkHeroPages = ["/", "/services", "/gallery", "/awareness", "/founder", "/contact", "/booking", "/events"];

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeLink, setActiveLink] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isStaff, signOut } = useAuth();

  // Check if current page has a dark hero section
  const hasDarkHero = darkHeroPages.includes(location.pathname);

  // Determine if we should show white text (for dark backgrounds)
  // Only applying white text logic if NOT scrolled and on a dark page
  const showWhiteText = hasDarkHero && !scrolled;

  useEffect(() => {
    // Check initial theme
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const toggleTheme = () => {
    document.documentElement.classList.add("theme-transitioning");

    if (isDark) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }

    setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning");
    }, 500);
  };

  // Close mobile menu whenever the location changes (route navigation)
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleNavClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith("#")) {
      e.preventDefault();
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      setIsOpen(false);
      return;
    }

    // Always ensure menu closes on any navigation attempt
    setIsOpen(false);

    if (location.pathname !== href) {
      return;
    }

    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    setIsOpen(false);
    navigate("/");
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-[100] transition-all duration-500 ease-in-out",
        isOpen
          ? "bg-transparent border-transparent"
          : scrolled
            ? "bg-background/80 backdrop-blur-md border-b border-border/40 shadow-sm supports-[backdrop-filter]:bg-background/60"
            : hasDarkHero
              ? "bg-gradient-to-b from-black/80 to-transparent py-4"
              : "bg-transparent py-4"
      )}
    >
      <div className={cn(
        "container mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500",
        scrolled ? "py-0" : "py-0"
      )}>
        <nav className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-3 group relative z-50"
            onClick={(e) => handleNavClick(e, "/")}
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-white rounded-lg p-1 shadow-lg shadow-white/10">
              <div className="absolute inset-0 bg-primary/20 rounded-lg blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <img
                src={logo}
                alt="Chill Thrive Logo"
                className="relative w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            </div>
            <div className="flex flex-col">
              <span className={cn(
                "text-xl font-bold leading-none tracking-tight transition-colors duration-300",
                showWhiteText && !isOpen ? "text-white" : "text-foreground"
              )}>
                Chill<span className="text-primary">Thrive</span>
              </span>
              <span className={cn(
                "hidden sm:block text-[10px] font-medium uppercase tracking-[0.3em] transition-colors duration-300 mt-1 color-[rgb(1,107,150)]",
                showWhiteText && !isOpen ? "text-white/80" : "text-muted-foreground"
              )}>
                Wellness Center
              </span>
            </div>
          </Link>

          {/* Desktop Nav - Island Style - Compact on LG, Full on XL */}
          <div className="hidden lg:flex items-center lg:static lg:translate-x-0 lg:mx-auto xl:absolute xl:left-1/2 xl:-translate-x-1/2 w-auto max-w-[60vw]">
            <div className={cn(
              "flex items-center gap-1 lg:gap-1 rounded-full px-1.5 lg:px-1.5 xl:px-2 py-1.5 transition-all duration-500 border",
              scrolled
                ? "bg-background/50 border-border/40 backdrop-blur-md shadow-sm"
                : showWhiteText
                  ? "bg-white/10 border-white/10 backdrop-blur-md"
                  : "bg-background/40 border-transparent backdrop-blur-sm"
            )}>
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  onMouseEnter={() => setActiveLink(link.href)}
                  onMouseLeave={() => setActiveLink(null)}
                  className={cn(
                    "relative px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 whitespace-nowrap",
                    location.pathname === link.href
                      ? scrolled ? "text-primary font-semibold" : "text-white font-semibold"
                      : scrolled
                        ? "text-muted-foreground hover:text-foreground"
                        : showWhiteText
                          ? "text-white/80 hover:text-white"
                          : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {/* Active Indicator */}
                  {location.pathname === link.href && (
                    <span
                      className={cn(
                        "absolute inset-0 rounded-full shadow-sm",
                        scrolled ? "bg-background shadow-inner" : "bg-white/20"
                      )}
                      style={{ animation: "scale-in 0.2s ease-out" }}
                    />
                  )}

                  {/* Hover Glow */}
                  {activeLink === link.href && location.pathname !== link.href && (
                    <span className={cn(
                      "absolute inset-0 rounded-full transition-colors",
                      scrolled ? "bg-muted/50" : showWhiteText ? "bg-white/10" : "bg-muted/50"
                    )} />
                  )}

                  <span className="relative z-10">{link.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={cn(
                "relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 overflow-hidden group z-50 hover:scale-105 active:scale-95",
                scrolled
                  ? "bg-muted/50 hover:bg-muted text-foreground border border-border/50"
                  : showWhiteText && !isOpen
                    ? "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                    : "bg-muted/50 hover:bg-muted text-foreground border border-border/50"
              )}
              aria-label="Toggle theme"
            >
              <div className={cn(
                "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-tr",
                isDark ? "from-indigo-500/20" : "from-amber-500/20"
              )} />
              <Sun className={cn(
                "w-4 h-4 absolute transition-all duration-500 ease-out",
                isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
              )} />
              <Moon className={cn(
                "w-4 h-4 absolute transition-all duration-500 ease-out",
                isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
              )} />
            </button>

            {/* Notification Menu */}
            <NotificationMenu scrolled={scrolled} showWhiteText={showWhiteText} />

            {/* Desktop Auth */}
            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "rounded-full p-1 pr-3 h-auto min-w-0 border transition-all duration-300 hover:scale-105 whitespace-nowrap",
                        scrolled
                          ? "border-border/50 hover:bg-muted/50"
                          : showWhiteText
                            ? "text-white border-white/20 hover:bg-white/10"
                            : "border-border/50 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className="relative w-7 h-7 lg:w-8 lg:h-8 rounded-full overflow-hidden border border-white/20 shadow-sm ring-1 ring-primary/20 shrink-0">
                          {user.photoURL ? (
                            <img
                              src={user.photoURL}
                              alt={user.email || ""}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                              crossOrigin="anonymous"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-tr from-primary via-primary to-accent flex items-center justify-center">
                              <User className="w-3.5 h-3.5 text-white drop-shadow-md" />
                            </div>
                          )}
                        </div>

                        <span className={cn(
                          "block text-xs font-semibold truncate max-w-[100px] text-left",
                          showWhiteText && !scrolled ? "text-white" : "text-foreground"
                        )}>
                          {user.displayName?.split(" ")[0] || user.email?.split("@")[0]}
                        </span>

                        <ChevronDown className={cn("block w-3 h-3 opacity-70", showWhiteText && !scrolled ? "text-white" : "text-foreground")} />
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-72 p-0 rounded-[2rem] border border-white/10 bg-[#0a0a0a]/95 backdrop-blur-2xl text-white shadow-2xl animate-in slide-in-from-top-2 duration-300 overflow-hidden ring-1 ring-white/5"
                  >
                    <div className="max-h-[min(calc(100vh-120px),580px)] overflow-y-auto custom-scrollbar">
                      {/* Header with Avatar */}
                      <div className="relative px-6 pt-8 pb-6 flex flex-col items-center">
                        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent opacity-50" />

                        <div className="relative group/avatar">
                          <div className="absolute -inset-2 bg-gradient-to-tr from-primary/20 to-blue-500/20 rounded-full blur-sm opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-500" />
                          <div className="relative w-20 h-20 rounded-full border border-white/10 p-1 bg-zinc-900 group-hover/avatar:border-primary/50 transition-all duration-500 shadow-2xl">
                            {user.photoURL ? (
                              <img
                                src={user.photoURL}
                                alt={user.displayName || ""}
                                className="w-full h-full rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gradient-to-tr from-primary/20 to-blue-500/20 flex items-center justify-center">
                                <User className="w-8 h-8 text-primary" />
                              </div>
                            )}
                          </div>
                          <div className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 rounded-full border-[3px] border-[#0a0a0a] shadow-lg animate-pulse" />
                        </div>

                        <div className="mt-4 text-center relative z-10">
                          <h3 className="text-xl font-bold tracking-tight text-white leading-tight">
                            {user.displayName || user.email?.split("@")[0]}
                            {isStaff && (
                              <Badge variant="secondary" className="ml-2 h-5 text-[10px] font-black uppercase tracking-tighter bg-primary/20 text-primary border-primary/20 align-top">
                                STAFF
                              </Badge>
                            )}
                          </h3>
                          <p className="text-[11px] text-zinc-500 font-medium truncate max-w-[200px] mt-1 italic">
                            {user.email}
                          </p>
                        </div>

                        <div className="mt-4 px-4 py-1.5 rounded-full bg-zinc-900/80 border border-white/5 shadow-inner relative z-10">
                          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-500">VIA FIREBASE</span>
                        </div>
                      </div>

                      <DropdownMenuSeparator className="bg-white/5 m-0" />

                      {/* Info Card Area */}
                      <div className="p-4 space-y-2">
                        <div className="group bg-zinc-900/40 hover:bg-zinc-900 transition-colors border border-white/5 rounded-2xl p-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/10 flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
                            <Mail className="w-4.5 h-4.5" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600">PRIMARY ACCESS</span>
                            <span className="text-[11px] font-bold text-zinc-300 truncate group-hover:text-primary transition-colors">{user.email}</span>
                          </div>
                        </div>
                      </div>

                      {/* Navigation Items */}
                      <div className="px-2 pb-2 space-y-1">
                        <DropdownMenuItem asChild className="rounded-xl cursor-pointer focus:bg-white/5 focus:text-white py-3 px-4 group transition-all">
                          <Link to="/profile" className="flex items-center gap-3 w-full">
                            <div className="w-8 h-8 rounded-lg bg-zinc-800/50 flex items-center justify-center group-focus:bg-primary/20 transition-colors">
                              <User className="w-4 h-4 text-zinc-400 group-focus:text-primary" />
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm">Personal Profile</span>
                              <span className="text-[10px] text-zinc-500">Settings & Security</span>
                            </div>
                          </Link>
                        </DropdownMenuItem>

                        <DropdownMenuItem asChild className="rounded-xl cursor-pointer focus:bg-white/5 focus:text-white py-3 px-4 group transition-all">
                          <Link to="/profile?tab=notifications" className="flex items-center gap-3 w-full">
                            <div className="w-8 h-8 rounded-lg bg-zinc-800/50 flex items-center justify-center group-focus:bg-amber-500/20 transition-colors">
                              <Bell className="w-4 h-4 text-zinc-400 group-focus:text-amber-400" />
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm">Inbox</span>
                              <span className="text-[10px] text-zinc-500">Messages & Alerts</span>
                            </div>
                          </Link>
                        </DropdownMenuItem>

                        {isStaff && (
                          <DropdownMenuItem asChild className="rounded-xl cursor-pointer focus:bg-white/5 focus:text-white py-3 px-4 group transition-all">
                            <Link to="/admin" className="flex items-center gap-3 w-full">
                              <div className="w-8 h-8 rounded-lg bg-zinc-800/50 flex items-center justify-center group-focus:bg-emerald-500/20 transition-colors">
                                <LayoutDashboard className="w-4 h-4 text-zinc-400 group-focus:text-emerald-400" />
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">Admin Dashboard</span>
                                <span className="text-[10px] text-zinc-500">Manage Systems</span>
                              </div>
                            </Link>
                          </DropdownMenuItem>
                        )}
                      </div>

                      <DropdownMenuSeparator className="bg-white/5 m-0" />

                      {/* Footer / Sign Out */}
                      <div className="p-4">
                        <Button
                          onClick={handleSignOut}
                          variant="ghost"
                          className="w-full h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-950/20 gap-3 font-black text-sm uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.98] border-0"
                        >
                          <LogOut className="w-4.5 h-4.5" />
                          Sign Out
                        </Button>
                      </div>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link to="/auth" className={cn(
                  "text-xs font-medium transition-colors hover:text-primary px-2 whitespace-nowrap",
                  showWhiteText && !scrolled ? "text-white hover:text-white/80" : "text-muted-foreground"
                )}>
                  Sign In
                </Link>
              )}

              <Button
                asChild
                className="rounded-full h-9 px-4 lg:px-5 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group overflow-hidden relative bg-primary hover:bg-primary/90 border-0"
              >
                <Link to="/booking" onClick={(e) => handleNavClick(e, "/booking")}>
                  <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,25%,rgba(255,255,255,0.3),50%,transparent)] translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                  <span className="relative font-bold tracking-wide text-xs whitespace-nowrap">Book Now</span>
                </Link>
              </Button>
            </div>

            {/* Mobile Toggle */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={cn(
                "lg:hidden relative w-10 h-10 flex items-center justify-center rounded-full transition-all duration-300 z-50",
                isOpen
                  ? "bg-primary text-white rotate-90"
                  : scrolled
                    ? "bg-muted text-foreground hover:bg-muted/80"
                    : showWhiteText
                      ? "bg-white/10 text-white hover:bg-white/20 backdrop-blur-md"
                      : "bg-muted text-foreground hover:bg-muted/80"
              )}
            >
              <div className="relative w-4 h-4 flex flex-col justify-center items-center gap-1">
                <span className={cn(
                  "block w-4 h-0.5 bg-current rounded-full transition-all duration-300",
                  isOpen ? "absolute rotate-45" : ""
                )} />
                <span className={cn(
                  "block w-4 h-0.5 bg-current rounded-full transition-all duration-300",
                  isOpen ? "opacity-0" : ""
                )} />
                <span className={cn(
                  "block w-4 h-0.5 bg-current rounded-full transition-all duration-300",
                  isOpen ? "absolute -rotate-45" : ""
                )} />
              </div>
            </button>
          </div>
        </nav>

        {/* Mobile Menu Overlay */}
        <div
          className={cn(
            "lg:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-2xl text-foreground h-screen w-screen transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)]",
            isOpen
              ? "opacity-100 translate-y-0 visible"
              : "opacity-0 -translate-y-4 invisible"
          )}
        >
          {/* Ambient Background Effects */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
          <div className="absolute -top-[20%] -right-[10%] w-[70vh] h-[70vh] bg-primary/10 rounded-full blur-[100px] pointer-events-none animate-pulse-glow" />
          <div className="absolute -bottom-[20%] -left-[10%] w-[60vh] h-[60vh] bg-accent/10 rounded-full blur-[100px] pointer-events-none animate-pulse-glow" style={{ animationDelay: "1s" }} />

          <div className="flex flex-col h-full pt-24 pb-safe px-6 overflow-y-auto relative z-10 no-scrollbar">

            {/* Main Navigation */}
            <div className="flex-1 flex flex-col gap-8">
              <nav className="flex flex-col gap-2">
                <p
                  className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2 mb-2"
                  style={{ opacity: isOpen ? 1 : 0, transition: "opacity 0.5s ease 0.1s" }}
                >
                  Menu
                </p>
                {navLinks.map((link, index) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className={cn(
                      "group flex items-center justify-between p-4 rounded-2xl transition-all duration-300 border border-transparent",
                      location.pathname === link.href
                        ? "bg-primary/10 text-primary border-primary/20 shadow-sm"
                        : "hover:bg-muted/60 text-foreground/80 hover:text-foreground hover:translate-x-1"
                    )}
                    style={{
                      opacity: isOpen ? 1 : 0,
                      transform: isOpen ? "translateY(0)" : "translateY(20px)",
                      transition: `all 0.4s cubic-bezier(0.16, 1, 0.3, 1) ${100 + index * 50}ms`
                    }}
                  >
                    <span className="text-lg font-semibold tracking-wide">{link.label}</span>
                    {location.pathname === link.href && (
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-glow" />
                    )}
                  </Link>
                ))}
              </nav>

              {/* Contact Information */}
              <div
                className="space-y-3"
                style={{
                  opacity: isOpen ? 1 : 0,
                  transform: isOpen ? "translateY(0)" : "translateY(20px)",
                  transition: "all 0.5s ease 0.4s"
                }}
              >
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2">Reach Us</p>
                <div className="grid grid-cols-1 gap-3">
                  <a href="tel:+919227025160" className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground font-medium">Call Us</span>
                      <span className="text-sm font-semibold text-foreground">+91 92270 25160</span>
                    </div>
                  </a>
                  <a href="mailto:hello@chillthrive.com" className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground font-medium">Email Us</span>
                      <span className="text-sm font-semibold text-foreground">hello@chillthrive.com</span>
                    </div>
                  </a>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="mt-8 space-y-6 pb-8">
              <div className="h-px bg-gradient-to-r from-border/10 via-border/60 to-border/10" />

              {/* Socials & Auth */}
              <div
                className="flex flex-col gap-6"
                style={{
                  opacity: isOpen ? 1 : 0,
                  transform: isOpen ? "translateY(0)" : "translateY(20px)",
                  transition: "all 0.5s ease 0.5s"
                }}
              >
                <div className="flex justify-between items-center px-2">
                  <span className="text-sm font-medium text-muted-foreground">Follow Us</span>
                  <div className="flex gap-4">
                    {socialLinks.map((social, i) => (
                      <a
                        key={i}
                        href={social.href}
                        className={cn("w-10 h-10 rounded-full bg-muted flex items-center justify-center text-foreground transition-all hover:scale-110 hover:bg-background hover:shadow-md", social.color)}
                      >
                        <social.icon className="w-5 h-5" />
                      </a>
                    ))}
                  </div>
                </div>

                {!user ? (
                  <div className="flex flex-col gap-3">
                    <Button
                      asChild size="lg"
                      className="rounded-2xl h-14 text-lg w-full lg:px-5 shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group overflow-hidden relative bg-primary hover:bg-primary/90 border-0"
                    >
                      <Link to="/booking" onClick={(e) => handleNavClick(e, "/booking")}>
                        <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,25%,rgba(255,255,255,0.3),50%,transparent)] translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                        <span className="relative font-bold tracking-wide whitespace-nowrap">Book a Session</span>
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg" className="w-full h-14 text-lg rounded-2xl border-border/50 hover:bg-muted/50">
                      <Link to="/auth" onClick={(e) => handleNavClick(e, "/auth")}>
                        Sign In
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5">
                    {/* Compact Mobile Profile Card */}
                    <div className="p-5 rounded-3xl bg-zinc-900/40 border border-white/5 backdrop-blur-md flex items-center gap-4">
                      <div className="relative">
                        <div className="w-14 h-14 rounded-2xl border border-white/10 p-0.5 bg-zinc-900 overflow-hidden shadow-lg">
                          {user.photoURL ? (
                            <img src={user.photoURL} alt="" className="w-full h-full rounded-2xl object-cover" />
                          ) : (
                            <div className="w-full h-full rounded-2xl bg-primary/20 flex items-center justify-center">
                              <User className="w-6 h-6 text-primary" />
                            </div>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#0a0a0a]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white truncate">{user.displayName || user.email?.split("@")[0]}</h4>
                          {isStaff && (
                            <Badge variant="secondary" className="h-4 text-[8px] font-black bg-primary/20 text-primary border-0">STAFF</Badge>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                      </div>
                    </div>

                    <Button
                      asChild size="lg"
                      className="rounded-2xl h-14 text-lg w-full shadow-xl shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all duration-300 group overflow-hidden relative bg-primary hover:bg-primary/90 border-0"
                    >
                      <Link to="/booking" onClick={(e) => handleNavClick(e, "/booking")}>
                        <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,25%,rgba(255,255,255,0.3),50%,transparent)] translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                        <span className="relative font-bold tracking-wide whitespace-nowrap">Book a Session</span>
                      </Link>
                    </Button>

                    <div className="grid grid-cols-2 gap-3">
                      <Button variant="outline" className="h-12 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold" asChild>
                        <Link to="/profile" onClick={(e) => handleNavClick(e, "/profile")}>
                          <User className="w-4 h-4 mr-2" /> Profile
                        </Link>
                      </Button>
                      {isStaff ? (
                        <Button variant="outline" className="h-12 rounded-2xl border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400 font-bold" asChild>
                          <Link to="/admin" onClick={(e) => handleNavClick(e, "/admin")}>
                            Dashboard
                          </Link>
                        </Button>
                      ) : (
                        <Button variant="outline" className="h-12 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold" asChild>
                          <Link to="/profile?tab=notifications" onClick={(e) => handleNavClick(e, "/profile")}>
                            <Bell className="w-4 h-4 mr-2" /> Inbox
                          </Link>
                        </Button>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      className="w-full h-12 rounded-2xl bg-red-600/90 hover:bg-red-600 text-white font-black uppercase tracking-widest shadow-lg shadow-red-950/20 border-0 transition-all active:scale-[0.98]"
                      onClick={handleSignOut}
                    >
                      <LogOut className="w-4 h-4 mr-2" /> Sign Out
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
