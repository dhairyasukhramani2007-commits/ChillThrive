import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { User, onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { auth } from "@/integrations/firebase/client";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  profileId: string | null;
  loading: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);

  const resolveUserData = async (email: string | null) => {
    if (!email) {
      setIsAdmin(false);
      setIsStaff(false);
      setProfileId(null);
      return;
    }

    try {
      // Parallel fetch for profile ID and Roles to save round-trip time
      const [rolesRes, profileRes] = await Promise.all([
        (supabase as any).rpc('get_user_roles', { p_email: email }),
        (supabase as any).rpc('get_profile_id_by_email', { p_email: email })
      ]);

      if (rolesRes.data) {
        const roleNames = rolesRes.data.map((r: any) => r.role);
        setIsAdmin(roleNames.includes("admin"));
        setIsStaff(roleNames.includes("staff") || roleNames.includes("admin"));
      }

      if (profileRes.data) {
        setProfileId(profileRes.data);
      }
    } catch (error) {
      console.error("Error resolving user data:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await resolveUserData(currentUser.email);
      } else {
        setProfileId(null);
        setIsAdmin(false);
        setIsStaff(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setProfileId(null);
      setIsAdmin(false);
      setIsStaff(false);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const refreshUserData = async () => {
    if (user?.email) {
      await resolveUserData(user.email);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profileId, loading, isAdmin, isStaff, signOut, refreshUserData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
