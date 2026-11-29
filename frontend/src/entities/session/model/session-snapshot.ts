/**
 * Снимок сессии: имя и аватарка последнего залогиненного пользователя.
 *
 * После полной перезагрузки страницы (F5, ввод адреса) стор авторизации
 * стартует со статусом 'loading', и до ответа /user/me хедер не знает,
 * кто на странице. Снимок в localStorage позволяет сразу показать профиль,
 * а /user/me проверяет сессию в фоне. Пишется после успешного /user/me,
 * стирается при выходе и при 401.
 */
export interface SessionSnapshot {
  name: string;
  avatarUrl: string | null;
}

export const SESSION_SNAPSHOT_KEY = 'comunicore:session';

const CHANGE_EVENT = 'comunicore:session-change';

let cachedRaw: string | null = null;
let cachedSnapshot: SessionSnapshot | null = null;

const parseSnapshot = (raw: string | null): SessionSnapshot | null => {
  if (!raw) return null;

  try {
    const data: unknown = JSON.parse(raw);

    if (
      typeof data === 'object' &&
      data !== null &&
      'name' in data &&
      typeof data.name === 'string'
    ) {
      const avatarUrl =
        'avatarUrl' in data && typeof data.avatarUrl === 'string'
          ? data.avatarUrl
          : null;

      return { name: data.name, avatarUrl };
    }
  } catch {
    // битый JSON — считаем, что снимка нет
  }

  return null;
};

const readRaw = (): string | null => {
  try {
    return localStorage.getItem(SESSION_SNAPSHOT_KEY);
  } catch {
    return null;
  }
};

// useSyncExternalStore требует одну и ту же ссылку, пока данные не менялись.
export const readSessionSnapshot = (): SessionSnapshot | null => {
  const raw = readRaw();

  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSnapshot = parseSnapshot(raw);
  }

  return cachedSnapshot;
};

export const saveSessionSnapshot = (snapshot: SessionSnapshot) => {
  const raw = JSON.stringify(snapshot);

  if (raw === readRaw()) return;

  try {
    localStorage.setItem(SESSION_SNAPSHOT_KEY, raw);
  } catch {
    return;
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const clearSessionSnapshot = () => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(SESSION_SNAPSHOT_KEY);
  } catch {
    // хранилище недоступно — снимка и так нет
  }

  delete document.documentElement.dataset.session;
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const subscribeSessionSnapshot = (onChange: () => void) => {
  // storage — изменения из других вкладок, CHANGE_EVENT — из этой
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
};

/**
 * Скрипт для <head>: выполняется до отрисовки страницы, пока React ещё не
 * загрузился. Если снимок есть — ставит <html data-session="user"> (CSS
 * в utils.css прячет кнопки входа и показывает профиль) и подставляет имя
 * и аватарку в элементы с data-session-name / data-session-avatar по мере
 * того, как парсер добавляет их в DOM.
 */
export const sessionPrepaintScript = `(function () {
  try {
    var raw = localStorage.getItem(${JSON.stringify(SESSION_SNAPSHOT_KEY)});
    if (!raw) return;
    var snapshot = JSON.parse(raw);
    if (!snapshot || typeof snapshot.name !== 'string') return;

    var root = document.documentElement;
    root.setAttribute('data-session', 'user');

    // Пишем только при расхождении: запись сама порождает мутацию,
    // и безусловная запись зациклила бы наблюдатель.
    var fill = function (el) {
      if (
        el.hasAttribute('data-session-name') &&
        el.textContent !== snapshot.name
      ) {
        el.textContent = snapshot.name;
      }
      if (
        el.hasAttribute('data-session-avatar') &&
        snapshot.avatarUrl &&
        el.getAttribute('src') !== snapshot.avatarUrl
      ) {
        el.setAttribute('src', snapshot.avatarUrl);
      }
    };
    var visit = function (node) {
      if (node.nodeType !== 1) return;
      fill(node);
      node.querySelectorAll('[data-session-name],[data-session-avatar]').forEach(fill);
    };

    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        visit(record.target);
        record.addedNodes.forEach(visit);
      });
    });
    observer.observe(root, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () {
      observer.disconnect();
    });
  } catch (e) {}
})();`;
