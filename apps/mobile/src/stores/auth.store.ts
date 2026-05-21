import { create } from 'zustand';

export interface RequestUser {
  id: string; name: string; email: string; role: string; avatarUrl: string | null;
  vendorId?: string; customerId?: string; deliveryAgentId?: string;
}

interface AuthState {
  user: RequestUser | null;
  accessToken: string | null;
  setAuth: (user: RequestUser, token: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  setAuth: (user, accessToken) => set({ user, accessToken }),
  clear: () => set({ user: null, accessToken: null }),
}));
