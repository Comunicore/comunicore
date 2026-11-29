'use client';

import { useSyncExternalStore } from 'react';

import {
  readSessionSnapshot,
  type SessionSnapshot,
  subscribeSessionSnapshot,
} from './session-snapshot';

const getServerSnapshot = () => undefined;

/**
 * undefined — на сервере и во время гидрации (localStorage ещё не читали),
 * null — снимка нет, объект — снимок последнего залогиненного пользователя.
 */
export const useSessionSnapshot = (): SessionSnapshot | null | undefined =>
  useSyncExternalStore(
    subscribeSessionSnapshot,
    readSessionSnapshot,
    getServerSnapshot,
  );
