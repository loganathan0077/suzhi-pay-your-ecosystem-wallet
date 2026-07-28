
import { useState, useEffect, createContext, useContext } from 'react';
import { fetchApi } from '@/lib/api';
import { useNavigate } from '@tanstack/react-router';

export interface User {
  suzhi_id: string;
  phone: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (phone: string, otp: string) => Promise<void>;
  devLogin: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAuth = () => {
      const storedToken = localStorage.getItem('suzhi_token');
      const storedUser = localStorage.getItem('suzhi_user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          console.error("Failed to parse user from local storage");
        }
      } else {
        setToken(null);
        setUser(null);
      }
      setIsLoading(false);
    };

    loadAuth();
    window.addEventListener('auth-change', loadAuth);
    return () => window.removeEventListener('auth-change', loadAuth);
  }, []);

  const login = async (phone: string, otp: string) => {
    const data = await fetchApi('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp })
    });
    
    if (data.success) {
      localStorage.setItem('suzhi_token', data.token);
      localStorage.setItem('suzhi_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('auth-change'));
    } else {
      throw new Error(data.message || 'Login failed');
    }
  };

  const devLogin = async () => {
    const data = await fetchApi('/auth/dev-login', {
      method: 'POST',
    });
    
    if (data.success) {
      localStorage.setItem('suzhi_token', data.token);
      localStorage.setItem('suzhi_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('auth-change'));
    } else {
      throw new Error(data.message || 'Dev Login failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('suzhi_token');
    localStorage.removeItem('suzhi_user');
    window.dispatchEvent(new Event('auth-change'));
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, devLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
