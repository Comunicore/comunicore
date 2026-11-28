'use client';

import { ReactNode, useEffect, useMemo } from 'react';

import useInterceptor from './useInterceptor';

import { saveSessionSnapshot, useAuthStore } from '@/entities/session';
import { mapAuthMeToUser, useAuthMeQuery } from '@/entities/user';

import { isApiUrl } from '@/shared/guards/isApiUrl.guard';

const InterceptorProvider = ({ children }: { children: ReactNode }) => {
  useInterceptor();

  const status = useAuthStore((state) => state.status);
  const { logout } = useAuthStore.getState().actions;

  const isEnabled = status === 'loading' || status === 'authenticated';

  const { data, error, isError } = useAuthMeQuery({
    enabled: isEnabled,
  });
  // Только профиль, без объекта с accessToken: в снимок не должно попадать
  // ничего, что лежит рядом с токеном.
  const userData = useMemo(() => (data ? mapAuthMeToUser(data) : null), [data]);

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
