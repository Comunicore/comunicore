'use client';

import { AuthButtons } from './AuthButtons';

import { ProfileActions } from '@/features/profile-actions';

import {
  selectStatus,
  useAuthStore,
  useSessionSnapshot,
} from '@/entities/session';
import { useUser } from '@/entities/user';

import { cn } from '@/shared/lib/classNames';

interface Props {
  className?: string;
  skeletonClassName?: string;
}

type View = 'prepaint' | 'profile' | 'guest' | 'skeleton';

/**
 * Блок авторизации в хедере: профиль, кнопки входа или скелетон.
 *
 * После полной перезагрузки страницы стор стартует со статусом 'loading',
 * и до ответа /user/me неизвестно, кто на странице. Чтобы хедер не мигал,
 * используем снимок сессии (entities/session):
 * - в HTML (до гидрации) рендерим и профиль, и кнопки — нужное показывает
 *   CSS по <html data-session>, который ставит скрипт в <head>;
 * - после гидрации, пока /user/me не ответил, показываем профиль из снимка,
 *   а без снимка — кнопки входа.
 */
export function AuthSlot({ className, skeletonClassName }: Props) {
  const status = useAuthStore(selectStatus);
  const snapshot = useSessionSnapshot();
  const isAuthenticated = status === 'authenticated';
  const { user, isError } = useUser({ enabled: isAuthenticated });

  let view: View;

  // Интерцептор ставит 'authenticated' раньше, чем ответ /user/me попадёт в кэш
  // React Query, — до этого берём данные из снимка, а без него показываем скелетон.
  if (isAuthenticated && (user || isError)) view = 'profile';
  else if (status === 'anonymous') view = 'guest';
  else if (snapshot === undefined) view = 'prepaint';
  else if (snapshot) view = 'profile';
  else view = isAuthenticated ? 'skeleton' : 'guest';

  const isPrepaint = view === 'prepaint';

  // Порядок слотов постоянный, чтобы React не пересоздавал профиль (и <img>
  // аватарки) при переходе prepaint → снимок → данные /user/me.
  return (
    <>
      {(view === 'profile' || isPrepaint) && (
        <ProfileActions
          className={cn(className, isPrepaint && 'session-user-only')}
          fallbackUser={snapshot}
        />
      )}
      {(view === 'guest' || isPrepaint) && (
        <AuthButtons
          className={cn(className, isPrepaint && 'session-guest-only')}
        />
      )}
      {view === 'skeleton' && (
        <div
          aria-hidden='true'
          className={cn(
            'bg-dark-1b animate-pulse rounded-[5px]',
            className,
            skeletonClassName,
          )}
        />
      )}
    </>
  );
}
