const USER_KEY = 'padeleando_user';

export function saveSession(user) { localStorage.setItem(USER_KEY, JSON.stringify(user)); }
export function clearSession()    { localStorage.removeItem(USER_KEY); }

export function clearUser() {
    localStorage.removeItem('padeleando_user')
    localStorage.removeItem('padeleando_session_start')
}