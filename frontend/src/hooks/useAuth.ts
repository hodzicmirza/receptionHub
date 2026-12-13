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
    staleTime: Infinity, // Changes only on login/logout
    refetchOnWindowFocus: false,
  });
};

export const useIsAuthenticated = () => {
  return useQuery({
    queryKey: authKeys.isAuthenticated,
    queryFn: isTokenValid,
    // Check token expiry every minute and when the tab gets focus again
    staleTime: 60000,
    refetchInterval: 60000,
    retry: false,
    refetchOnWindowFocus: true,
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ Username, Password }: { Username: string; Password: string }) =>
      loginApi(Username, Password),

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
