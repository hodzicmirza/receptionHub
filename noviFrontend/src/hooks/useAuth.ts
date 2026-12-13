import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  loginApi,
  logoutApi,
  getStoredUser,
  isTokenValid,
  setStoredSession,
  clearStoredSession,
} from '../services/authService.ts';

export const authKeys = {
  user: ['auth', 'user'] as const,
  isAuthenticated: ['auth', 'isAuthenticated'] as const,
};

export const useCurrentUser = () => {
  return useQuery({
    queryKey: authKeys.user,
    queryFn: getStoredUser,
    staleTime: Infinity, // Ne mijenja se osim login/logout
    refetchOnWindowFocus: false,
  });
};

export const useIsAuthenticated = () => {
  return useQuery({
    queryKey: authKeys.isAuthenticated,
    queryFn: isTokenValid,
    // Provjeri isticanje tokena svake minute i pri povratku na tab
    staleTime: 60000,
    refetchInterval: 60000,
    retry: false,
    refetchOnWindowFocus: true,
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ KorisnickoIme, Lozinka }: { KorisnickoIme: string; Lozinka: string }) =>
      loginApi(KorisnickoIme, Lozinka),

    onSuccess: (user) => {
      setStoredSession(user);

      queryClient.setQueryData(authKeys.user, user);
      queryClient.setQueryData(authKeys.isAuthenticated, true);

      queryClient.invalidateQueries();
    },

    onError: () => {
      clearStoredSession();
      queryClient.setQueryData(authKeys.user, null);
      queryClient.setQueryData(authKeys.isAuthenticated, false);
      queryClient.clear();
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutApi,

    onSuccess: () => {
      clearStoredSession();

      queryClient.setQueryData(authKeys.user, null);
      queryClient.setQueryData(authKeys.isAuthenticated, false);

      queryClient.clear();
    },

    onError: () => {
      clearStoredSession();
      queryClient.setQueryData(authKeys.user, null);
      queryClient.setQueryData(authKeys.isAuthenticated, false);
      queryClient.clear();
    },
  });
};
