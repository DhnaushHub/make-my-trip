import { ApiRequestError, apiRequest } from '../mock-api/apiClient';
import { AuthResponse, User } from '../../types';

let currentUser: User | null = null;

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
  countryCode?: string;
  country?: string;
  state?: string;
  district?: string;
  cityOrVillage?: string;
  locationConsent?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  preferredLanguage?: string;
  travelPreferences?: string[];
}

export interface ProfileUpdatePayload {
  name: string;
  phone: string;
  countryCode?: string;
  country?: string;
  state?: string;
  district?: string;
  cityOrVillage?: string;
  locationConsent?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  preferredLanguage?: string;
  travelPreferences?: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

function normalizeUser(user: User): User {
  const roll = (user.roll || user.role || 'USER').toUpperCase();
  return {
    ...user,
    roll,
    role: roll === 'ADMIN' ? 'ADMIN' : 'USER',
  };
}

export function getCachedUser(): User | null {
  return currentUser;
}

export function setCachedUser(user: User | null): void {
  currentUser = user ? normalizeUser(user) : null;
}

export async function loginUser(payload: LoginPayload): Promise<{ auth: AuthResponse; mode: 'backend' }> {
  const auth = await apiRequest<AuthResponse>('/user/login', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    }),
  });
  auth.user = normalizeUser(auth.user);
  setCachedUser(auth.user);
  return { auth, mode: 'backend' };
}

export async function signupUser(
  payload: SignupPayload
): Promise<{ auth: AuthResponse; mode: 'backend' }> {
  if (!/^[0-9]{10}$/.test(payload.phone.trim())) {
    throw new Error('Phone number must be exactly 10 digits.');
  }
  const passwordBytes = new TextEncoder().encode(payload.password).length;
  if (payload.password.length < 10 || passwordBytes > 72) {
    throw new Error('Password must be at least 10 characters and no more than 72 UTF-8 bytes.');
  }

  const auth = await apiRequest<AuthResponse>('/user/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      countryCode: payload.countryCode || '+91',
      phone: payload.phone.trim(),
      country: payload.country?.trim() || 'India',
      state: payload.state?.trim(),
      district: payload.district?.trim(),
      cityOrVillage: payload.cityOrVillage?.trim(),
      locationConsent: Boolean(payload.locationConsent),
      latitude: payload.locationConsent ? payload.latitude ?? null : null,
      longitude: payload.locationConsent ? payload.longitude ?? null : null,
      preferredLanguage: payload.preferredLanguage || 'English',
      travelPreferences: payload.travelPreferences || [],
    }),
  });
  auth.user = normalizeUser(auth.user);
  setCachedUser(auth.user);
  return { auth, mode: 'backend' };
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest('/user/logout', { method: 'POST' });
  } finally {
    setCachedUser(null);
  }
}

export async function fetchCurrentProfile(): Promise<User | null> {
  try {
    const user = await apiRequest<User>('/user/profile');
    const normalized = normalizeUser(user);
    setCachedUser(normalized);
    return normalized;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      setCachedUser(null);
      return null;
    }
    throw error;
  }
}

export async function updateUserProfile(updates: ProfileUpdatePayload): Promise<User> {
  const updated = await apiRequest<User>('/user/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  const normalized = normalizeUser(updated);
  setCachedUser(normalized);
  return normalized;
}

export async function sendEmailVerification(): Promise<{ message: string; deliveryMode?: string; verificationCode?: string }> {
  return apiRequest('/user/send-verification', { method: 'POST' });
}

export async function verifyEmailCode(token: string): Promise<{ message: string; user: User }> {
  const res = await apiRequest<{ message: string; user: User }>('/user/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token: token.trim() }),
  });
  if (res.user) {
    res.user = normalizeUser(res.user);
    setCachedUser(res.user);
  }
  return res;
}

export async function sendMobileOtp(): Promise<{ message: string; deliveryMode?: string; otpDemo?: string }> {
  return apiRequest('/user/send-otp', { method: 'POST' });
}

export async function verifyMobileOtp(otp: string): Promise<{ message: string; user: User }> {
  const res = await apiRequest<{ message: string; user: User }>('/user/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ otp: otp.trim() }),
  });
  if (res.user) {
    res.user = normalizeUser(res.user);
    setCachedUser(res.user);
  }
  return res;
}

export async function forgotPassword(email: string): Promise<{ message: string; deliveryMode?: string; resetToken?: string }> {
  return apiRequest('/user/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  const passwordBytes = new TextEncoder().encode(newPassword).length;
  if (newPassword.length < 10 || passwordBytes > 72) {
    throw new Error('Password must be at least 10 characters and no more than 72 UTF-8 bytes.');
  }
  return apiRequest('/user/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token: token.trim(), newPassword }),
  });
}

export async function changeUserPassword(oldPassword: string, newPassword: string): Promise<string> {
  const passwordBytes = new TextEncoder().encode(newPassword).length;
  if (newPassword.length < 10 || passwordBytes > 72) {
    throw new Error('New password must be at least 10 characters and no more than 72 UTF-8 bytes.');
  }
  const response = await apiRequest<{ message: string }>('/user/change-password', {
    method: 'POST',
    body: JSON.stringify({ oldPassword, newPassword }),
  });
  setCachedUser(null);
  return response.message;
}

export async function fetchAdminUsers(): Promise<User[]> {
  return apiRequest<User[]>('/admin/users');
}
