'use client';

import { ReactNode, useEffect } from 'react';

import useInterceptor from './useInterceptor';

import { saveSessionSnapshot, useAuthStore } from '@/entities/session';
import { useUser } from '@/entities/user';

import { isApiUrl } from '@/shared/guards/isApiUrl.guard';

const InterceptorProvider = ({ children }: { children: ReactNode }) => {
  useInterceptor();

  const status = useAuthStore((state) => state.status);
  const { logout } = useAuthStore.getState().actions;

  const isEnabled = status === 'loading' || status === 'authenticated';

  const { user, error, isError } = useUser({
    enabled: isEnabled,
  });
  const userData = user?.user;

  useEffect(() => {
    if (isError && error) {
      logout();
    }
  }, [isError, error, logout]);

  // Снимок для следующей полной перезагрузки: хедер покажет профиль сразу,
  // не дожидаясь /user/me. Аватарку берём ту же, что выберет ProfileAvatar.
  useEffect(() => {
    if (status !== 'authenticated' || !userData) return;

    saveSessionSnapshot({
      name: userData.name,
      avatarUrl: isApiUrl(userData.avatarUrl) ? userData.avatarUrl : null,
    });
  }, [status, userData]);

  return <>{children}</>;
};

export default InterceptorProvider;
