'use client';

import { useMemo } from 'react';

import type { ApiUser, ApiUserEnvelope } from './apiUser.types';
import type { AuthMeResponse } from './authMe.types';
import { mapApiUserToUser } from './mapApiUserToUser';
import { useAuthMeQuery } from './useAuthMeQuery';
import type { User } from './user.types';

type AuthMePayload = ApiUser | ApiUserEnvelope;

const isEnvelope = (data: AuthMePayload): data is ApiUserEnvelope =>
  'user' in data && typeof data.user === 'object' && data.user !== null;

// Профиль из ответа /user/me без accessToken: его можно хранить и показывать,
// не таская рядом токен.
export const mapAuthMeToUser = (data: AuthMePayload): User =>
  mapApiUserToUser(isEnvelope(data) ? data.user : data);

const toAuthMeResponse = (data: AuthMePayload): AuthMeResponse => ({
  accessToken: isEnvelope(data) ? (data.accessToken ?? '') : '',
  user: mapAuthMeToUser(data),
});

export const useUser = (options?: { enabled?: boolean }) => {
  const { data, ...query } = useAuthMeQuery(options);

  const user = useMemo(() => (data ? toAuthMeResponse(data) : null), [data]);

  return {
    user,
    ...query,
  };
};
