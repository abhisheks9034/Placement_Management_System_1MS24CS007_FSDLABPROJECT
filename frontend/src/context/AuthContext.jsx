import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from '../utils/authStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = getStoredToken();
    if (!token) {
      clearStoredAuth();
      setUser(null);
      setStudent(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStudent(data.student || null);
      setStoredAuth({ user: data.user });
    } catch {
      clearStoredAuth();
      setUser(null);
      setStudent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (email, password, expectedRole) => {
    const { data } = await api.post('/auth/login', {
      email,
      password,
      expectedRole,
    });
    setStoredAuth({ token: data.token, user: data.user });
    setUser(data.user);
    setStudent(data.student || null);
    return data;
  };

  const registerStudent = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setStoredAuth({ token: data.token, user: data.user });
    setUser(data.user);
    setStudent(data.student || null);
    return data;
  };

  const logout = () => {
    clearStoredAuth();
    setUser(null);
    setStudent(null);
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    setStudent(data.student || null);
    setStoredAuth({ user: data.user });
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        student,
        setStudent,
        loading,
        login,
        registerStudent,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
