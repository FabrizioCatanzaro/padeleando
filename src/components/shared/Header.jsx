import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ArrowLeft, User, CircleHelp, Bell, Search, Download, Volume2, VolumeX, UserPlus, Check, LayoutGrid, CreditCard, Shield, LogOut, Building2, AlarmClock, CalendarClock, Wallet, Award } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import useHideOnScroll from '../../hooks/useHideOnScroll'
import { openInstallPrompt } from '../../utils/pwa'
import { api } from '../../utils/api'
import { renderRichText } from '../../utils/richText'
import logoUrl from '../../assets/padeleando-logo.webp'
import logoTxtUrl from '../../assets/padeleando-txt.webp'
import PlayerAvatar from './PlayerAvatar'
import { useAlerts } from '../../context/useAlerts'
import { playTone, TONES } from '../../utils/sound'
import { notifTitle, notifSummary, registrationText, registrationHref, isRegistrationNotif, torneoConCategoria, isFriendlyNotif, friendlyText, friendlyHref, isClaimNotif, claimText, claimHref, isMatchNotif, matchHref, isAchievementNotif, achievementText, achievementHref, NOTIFS_CHANGED, bookingNotifHref, clubPlanText, clubPlanHref } from '../../utils/notifText'
import ShareAppModal from './ShareAppModal'
import HeaderSearch from './HeaderSearch'
import { useSummary } from '../../hooks/useSummary'
import { userHasRole } from '../../utils/plan'

// Preferencia de sonido de la campana, apagada por defecto.
const SOUND_KEY = 'notif_sound'

const MENU_ITEM = 'w-full flex items-center gap-2.5 text-left px-4 py-2.5 text-sm font-sans bg-transparent border-0 cursor-pointer transition-colors hover:bg-border-mid'
const MENU_ITEM_ICON = 16


function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'ahora';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `${d}d`;
  return new Date(dateStr).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
}

function NotifItemText({ n, onNavigate }) {
  if (n.type === 'admin_message') return (
    <div>
      <div className="font-semibold text-white text-[12px]">{n.title}</div>
      <div className="text-dim text-[11px] mt-0.5 line-clamp-2">{renderRichText(n.body)}</div>
    </div>
  );
  const actor = <span className="font-semibold text-white">@{n.actor_username ?? n.actor_name}</span>;
  if (n.type === 'follow') return <>{actor} te empezó a seguir</>;
  if (n.type === 'invitation') return (
    <>{actor} te invitó a{' '}
      {n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.group_name ?? 'una categoría'}</span>
      ) : (
        <span className="text-white font-semibold">{n.group_name ?? 'una categoría'}</span>
      )}
      {n.player_name ? <> como <span className="text-brand">{n.player_name}</span></> : null}</>
  );
  if (n.type === 'join_request') return (
    <>{actor} solicitó unirse al torneo{' '}
      <span className="text-white font-semibold">{torneoConCategoria(n)}</span>
      {n.requested_player_name ? <> como <span className="text-brand">{n.requested_player_name}</span></> : null}</>
  );
  if (n.type === 'new_tournament') return (
    <>{actor} creó{' '}
      {n.tournament_id && n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}/torneo/${n.tournament_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.tournament_name ?? 'un torneo'}</span>
      ) : (
        <span className="text-white font-semibold">{n.tournament_name ?? 'un torneo'}</span>
      )}{' '}en{' '}
      {n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.group_name ?? 'una categoría'}</span>
      ) : (
        <span className="text-white font-semibold">{n.group_name ?? 'una categoría'}</span>
      )}</>
  );
  if (n.type === 'club_tournament_signup') return (
    <>Abrió la inscripción de{' '}
      {n.tournament_id && n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}/torneo/${n.tournament_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.tournament_name ?? 'un torneo'}</span>
      ) : (
        <span className="text-white font-semibold">{n.tournament_name ?? 'un torneo'}</span>
      )}{' '}en <span className="text-white font-semibold">{n.body ?? 'un club que seguís'}</span></>
  );
  if (n.type === 'collab_invite') return (
    <>{actor} te invitó a co-organizar{' '}
      {n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.group_name ?? 'una categoría'}</span>
      ) : (
        <span className="text-white font-semibold">{n.group_name ?? 'una categoría'}</span>
      )}</>
  );
  if (n.type === 'ownership_transfer') return (
    <>{actor} quiere transferirte la propiedad de{' '}
      <span className="text-white font-semibold">{n.group_name ?? 'una categoría'}</span></>
  );
  if (n.type === 'ownership_received') return (
    <>Ahora sos dueño de{' '}
      {n.group_id ? (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}`); }}
          className="text-white font-semibold cursor-pointer hover:text-brand transition-colors"
        >{n.group_name ?? 'una categoría'}</span>
      ) : (
        <span className="text-white font-semibold">{n.group_name ?? 'una categoría'}</span>
      )}{' '}
      porque su organizador eliminó su cuenta.</>
  );
  if (n.type === 'player_unlinked') return (
    <>{n.body}{' '}
      {n.group_id && (
        <span
          onClick={(e) => { e.stopPropagation(); onNavigate(`/cat/${n.group_id}`); }}
          className="text-brand cursor-pointer hover:underline"
        >Ver categoría →</span>
      )}</>
  );
  // Si el actor es el admin que resolvió, no se expone su identidad
  if (n.type === 'club_request') return n.actor_is_admin ? <>{n.body}</> : <>{actor} {n.body}</>;
  if (n.type === 'club_claim')   return n.actor_is_admin ? <>{n.body}</> : <>{actor} {n.body}</>;
  if (n.type === 'premium_claim') return <>{actor} {n.body}</>;
  // El body viene armado del back: sin rama propia notifSummary lo recortaba a 120 caracteres
  if (n.type === 'booking_requested') return <>{n.body}</>;
  if (n.type === 'club_staff_invite') return <>{actor} te invitó a ser encargado de <span className="text-white font-semibold">{n.body ?? 'un club'}</span></>;
  if (n.type === 'club_staff_joined') return <>{actor} ahora es encargado de tu club: {n.body}</>;
  if (n.type.startsWith('club_plan') || n.type === 'club_trial_ending') return <>{clubPlanText(n)}</>;
  if (n.type === 'booking_decided')   return <>{n.body}</>;
  if (n.type === 'booking_cancelled') return <>{n.body}</>;
  if (n.type === 'fixed_turn_created' || n.type === 'fixed_turn_absence') return <>{n.body}</>;
  if (isRegistrationNotif(n)) return <>{registrationText(n)}</>;
  if (isFriendlyNotif(n)) return <>{friendlyText(n)}</>;
  if (isClaimNotif(n)) return <>{claimText(n)}</>;
  if (isAchievementNotif(n)) return <>{achievementText(n)}</>;
  // Un tipo sin rama propia se leía como una notificación en blanco.
  return <>{notifSummary(n)}</>;
}

// panel: { role, guard } en el panel del club, sin buscador y con "Volver a Padeleando"
export default function Header({ panel = null }) {
  const [menuOpen,      setMenuOpen]      = useState(false)
  const [searchOpen,    setSearchOpen]    = useState(false)
  const [notifOpen,     setNotifOpen]     = useState(false)
  const [notifCount,    setNotifCount]    = useState(0)
  const [notifs,        setNotifs]        = useState([])
  const [notifLoading,  setNotifLoading]  = useState(false)
  const [notifSound,    setNotifSound]    = useState(() => localStorage.getItem(SOUND_KEY) === '1')
  const [shareAppOpen,  setShareAppOpen]  = useState(false)

  const { user, isLoggedIn, logout } = useAuth()
  const summary = useSummary()
  const stats = summary?.stats
  const { pushAlert } = useAlerts()
  // El intervalo lee el toggle por ref: no queremos reiniciarlo al cambiarlo.
  const soundOnRef  = useRef(notifSound)
  soundOnRef.current = notifSound
  // Contador del ciclo anterior; null hasta la primera respuesta.
  const lastCountRef = useRef(null)
  const lastAlertRef = useRef(null)
  const { available: canInstallApp } = usePwaInstall()
  const navigate  = useNavigate()
  const location  = useLocation()
  const menuRef   = useRef(null)
  const notifRef  = useRef(null)
  const sheetRef  = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target) && !sheetRef.current?.contains(e.target)) setMenuOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Atajo del buscador en cualquier página.
  useEffect(() => {
    if (!isLoggedIn) return
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isLoggedIn])

  // Cada 45 s y sólo con la pestaña visible.
  useEffect(() => {
    if (!isLoggedIn) { setNotifCount(0); lastCountRef.current = null; return; }

    const fetchCount = (e) => {
      if (document.hidden) return;
      const forced = e?.type === NOTIFS_CHANGED;
      api.notifications.count()
        .then(d => {
          const count = d.count ?? 0;
          const prev  = lastCountRef.current;
          lastCountRef.current = count;
          setNotifCount(count);
          // Sólo cuando sube: si no, cada recarga repetiría la última pendiente.
          const nuevo = forced ? isAchievementNotif(d.latest) : prev != null && count > prev;
          if (!d.latest || !nuevo || lastAlertRef.current === d.latest.id) return;
          lastAlertRef.current = d.latest.id;
          if (soundOnRef.current) playTone(TONES.notification);
          pushAlert({
            kind: 'notification',
            title: notifTitle(d.latest),
            body: notifSummary(d.latest),
            onClick: () => navigate('/notifications'),
          });
        })
        .catch(() => {});
    };

    fetchCount();
    const id = setInterval(fetchCount, 45_000);
    // Al volver a la pestaña, ponerse al día sin esperar al próximo intervalo.
    document.addEventListener('visibilitychange', fetchCount);
    window.addEventListener(NOTIFS_CHANGED, fetchCount);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', fetchCount);
      window.removeEventListener(NOTIFS_CHANGED, fetchCount);
    };
  }, [isLoggedIn, pushAlert, navigate])

  function toggleNotifSound() {
    setNotifSound(v => {
      const next = !v;
      localStorage.setItem(SOUND_KEY, next ? '1' : '0');
      if (next) playTone(TONES.confirm); // el gesto habilita el audio del navegador
      return next;
    });
  }

  const openNotifications = useCallback(async () => {
    if (notifOpen) { setNotifOpen(false); return; }
    setMenuOpen(false);
    setNotifOpen(true);
    setNotifLoading(true);
    try {
      const data = await api.notifications.list(8);
      setNotifs(data);
      if (notifCount > 0) {
        api.notifications.markAllRead().catch(() => {});
        setNotifCount(0);
      }
    } catch { /* ignore */ }
    finally { setNotifLoading(false); }
  }, [notifOpen, notifCount])

  function updateNotif(id, patch) {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, ...patch } : n));
  }

  async function handleFollow(n) {
    try {
      if (n.is_following_back) {
        await api.follows.unfollow(n.actor_username);
        updateNotif(n.id, { is_following_back: false });
      } else {
        await api.follows.follow(n.actor_username);
        updateNotif(n.id, { is_following_back: true });
      }
    } catch { /* ignore */ }
  }

  async function handleInvitation(n, action) {
    try {
      await api.invitations.respond(n.entity_id, action);
      updateNotif(n.id, { invitation_status: action === 'accept' ? 'accepted' : 'rejected' });
    } catch { /* ignore */ }
  }

  async function handleJoinRequest(n, action, playerId) {
    try {
      if (action === 'accept') {
        await api.joinRequests.accept(n.entity_id, playerId);
      } else {
        await api.joinRequests.reject(n.entity_id);
      }
      updateNotif(n.id, { request_status: action === 'accept' ? 'accepted' : 'rejected' });
    } catch { /* ignore */ }
  }

  async function handleCollabInvite(n, action) {
    try {
      const status = action === 'accept' ? 'accepted' : 'rejected';
      if (n.type === 'club_staff_invite') {
        await api.clubs.staff.respond(n.entity_id, action);
        updateNotif(n.id, { staff_invite_status: status });
      } else {
        await api.collaborators.respondInvite(n.entity_id, action);
        updateNotif(n.id, { collab_status: status });
      }
    } catch { /* ignore */ }
  }

  async function handleTransfer(n, action) {
    try {
      await api.transfers.respond(n.entity_id, action);
      updateNotif(n.id, { transfer_status: action === 'accept' ? 'accepted' : 'rejected' });
    } catch { /* ignore */ }
  }

  // Con un desplegable abierto el header se queda quieto: si se ocultara, se
  // llevaría el menú o las notificaciones con él.
  const hideHeader = useHideOnScroll({ disabled: !!panel || menuOpen || notifOpen || shareAppOpen });
  const salir = (path) => (panel?.guard ?? ((fn) => fn()))(() => (location.pathname === path ? navigate(0) : navigate(path)));

  function go(path) {
    setMenuOpen(false);
    navigate(path);
  }

  // Salida permanente para quien cerró el cartel automático sin querer.
  const installItem = canInstallApp && (
    <button
      onClick={() => { setMenuOpen(false); openInstallPrompt(); }}
      className={`${MENU_ITEM} text-content hover:text-white`}
    >
      <Download size={MENU_ITEM_ICON} className="shrink-0" />
      Instalar app
    </button>
  );

  const menuBody = (
    <>
      {isLoggedIn ? (
        <>
          {/* Header del menú — avatar + nombre */}
          <div
            className="flex items-center gap-3 px-4 py-3 border-b border-border-mid cursor-pointer hover:bg-border-mid transition-colors"
            onClick={() => go(`/u/${user?.username}`)}
          >
            <PlayerAvatar name={user?.name} src={user?.avatar_url ?? null} size={38} premium={userHasRole(user, 'jugador')} />
            <div className="min-w-0">
              <div className="text-sm text-white font-sans font-semibold truncate">{user?.name}</div>
              <div className="text-[11px] font-mono text-dim truncate">
                @{user?.username}{user?.category && ` · ${user.category}`}
                {stats?.partidos > 0 && ` · ${stats.partidos} partidos · ${stats.win_pct}%`}
              </div>
            </div>
          </div>

          {/* En desktop Tus clubes y Mis categorías ya están en el menú lateral. */}
          {user?.owned_clubs?.length > 0 && (
            <div className="py-1 border-b border-border-mid lg:hidden">
              <div className="px-4 pt-2 pb-1 font-sans text-[10px] font-bold tracking-[2px] text-muted">TUS CLUBES</div>
              {user.owned_clubs.map((c) => (
                <button key={c.id} onClick={() => window.open(`/club/${c.id}/panel`, '_blank', 'noopener')}
                  className={`${MENU_ITEM} text-content hover:text-white`}>
                  <Building2 size={MENU_ITEM_ICON} className="shrink-0" />
                  <span className="truncate min-w-0">{c.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="py-1">
            <button onClick={() => go('/torneos/organizar')}
              className={`${MENU_ITEM} text-content hover:text-white lg:hidden`}>
              <LayoutGrid size={MENU_ITEM_ICON} className="shrink-0" />
              Mis categorías
            </button>
            {summary?.managed_groups?.length > 0 && (
              <button onClick={() => go('/torneos/cobros')}
                className={`${MENU_ITEM} text-content hover:text-white`}>
                <Wallet size={MENU_ITEM_ICON} className="shrink-0" />
                Cobros
              </button>
            )}
            <button onClick={() => go('/subscription/manage')}
              className={`${MENU_ITEM} text-content hover:text-white`}>
              <CreditCard size={MENU_ITEM_ICON} className="shrink-0" />
              Mi plan
            </button>
            <button onClick={() => { setMenuOpen(false); setShareAppOpen(true); }}
              className={`${MENU_ITEM} text-content hover:text-white`}>
              <UserPlus size={MENU_ITEM_ICON} className="shrink-0" />
              Invitar amigos
            </button>
            <Link
              to="/ayuda"
              onClick={() => setMenuOpen(false)}
              className={`${MENU_ITEM} text-content hover:text-white`}
            >
              <CircleHelp size={MENU_ITEM_ICON} className="shrink-0" />
              Ayuda
            </Link>
            {installItem}
            {user?.role === 'admin' && (
              <button onClick={() => go('/admin')}
                className={`${MENU_ITEM} text-content hover:text-white lg:hidden`}>
                <Shield size={MENU_ITEM_ICON} className="shrink-0" />
                Administración
              </button>
            )}
          </div>

          <div className="border-t border-border-mid py-1">
            <button
              onClick={() => { setMenuOpen(false); logout(); navigate('/'); }}
              className={`${MENU_ITEM} text-danger`}
            >
              <LogOut size={MENU_ITEM_ICON} className="shrink-0" />
              Cerrar sesión
            </button>
          </div>
        </>
      ) : (
        <div className="py-1">
          <button onClick={() => go('/login')}
            className={`${MENU_ITEM} text-content hover:text-white`}>
            <User size={MENU_ITEM_ICON} className="shrink-0" />
            Iniciar sesión
          </button>
          <Link
            to="/ayuda"
            onClick={() => setMenuOpen(false)}
            className={`${MENU_ITEM} text-content hover:text-white`}
          >
            <CircleHelp size={MENU_ITEM_ICON} className="shrink-0" />
            Ayuda
          </Link>
          {installItem}
        </div>
      )}
    </>
  )

  return (
    <div
      className={`sticky top-0 z-40 px-5 py-3 flex justify-between items-center border-b border-border bg-base transition-transform duration-300 ${
        hideHeader ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-4 min-w-0">
      <div
        className="flex flex-row gap-2 items-center cursor-pointer"
        onClick={() => salir('/')}
      >
        {/* width/height explícitos: sin ellos el navegador no reserva espacio
            hasta que la imagen carga, y el layout salta. Lighthouse lo midió
            como un CLS de 0,685 originado en este <img>. */}
        <img className="w-8 hidden md:block" src={logoUrl} width="32" height="32" alt="" />
        <img className="h-9" src={logoTxtUrl} width="174" height="36" alt="Padeleando" />
      </div>
      {panel && (
        <a href="/" onClick={(e) => { e.preventDefault(); salir('/') }}
          className="hidden sm:inline-flex items-center gap-2 pl-4 border-l border-border-strong text-[14px] font-semibold text-content no-underline hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> Volver a Padeleando
        </a>
      )}
      </div>

      {isLoggedIn && !panel && (
        <div className="hidden lg:flex flex-1 justify-center px-6">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Buscar"
            className="w-full max-w-[440px] h-10 px-3 flex items-center gap-2.5 rounded-lg border border-border-mid bg-surface text-muted font-sans text-[13px] cursor-pointer hover:border-border-strong hover:text-content transition-colors">
            <Search size={16} className="shrink-0" />
            <span className="flex-1 text-left truncate">Buscar jugadores, torneos, clubes…</span>
            <kbd className="font-mono text-[10px] border border-border-strong rounded px-1.5 py-0.5 text-dim">⌘K</kbd>
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        {isLoggedIn && !panel && (
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Buscar"
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-transparent border-0 text-content cursor-pointer hover:text-white">
            <Search size={19} />
          </button>
        )}
        {/* Bell — notificaciones */}
        {isLoggedIn && (
          <div className="relative" ref={notifRef}>
            <button
              onClick={openNotifications}
              className="relative bg-transparent border border-border-strong p-2 rounded-lg cursor-pointer text-muted hover:text-soft hover:border-border-mid transition-colors"
              aria-label="Notificaciones"
            >
              <Bell size={18} />
              {notifCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-brand text-base text-[9px] font-mono font-bold w-4 h-4 rounded-full flex items-center justify-center leading-none animate-pulse">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 bg-surface border border-border-strong rounded-xl z-50 overflow-hidden shadow-2xl" style={{ width: 340 }}>
                <div className="px-4 py-3 flex items-center justify-between border-b border-border-mid">
                  <span className="text-[10px] font-mono tracking-widest text-muted">NOTIFICACIONES</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleNotifSound}
                      title={notifSound ? 'Silenciar avisos' : 'Avisar con sonido'}
                      aria-label={notifSound ? 'Silenciar avisos' : 'Avisar con sonido'}
                      className={`bg-transparent border-none cursor-pointer transition-colors ${notifSound ? 'text-brand' : 'text-dim hover:text-soft'}`}
                    >
                      {notifSound ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    </button>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-[10px] font-mono text-dim hover:text-soft transition-colors"
                    >
                      Ver todas
                    </Link>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {notifLoading ? (
                    <div className="px-4 py-6 text-center text-dim text-xs font-mono">Cargando...</div>
                  ) : notifs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-dim text-xs font-mono">Sin notificaciones</div>
                  ) : (
                    notifs.map(n => (
                      <DropdownNotifItem
                        key={n.id}
                        n={n}
                        onNavigate={(path) => { setNotifOpen(false); navigate(path); }}
                        onFollow={() => handleFollow(n)}
                        onInvitation={(action) => handleInvitation(n, action)}
                        onJoinRequest={(action, playerId) => handleJoinRequest(n, action, playerId)}
                        onCollabInvite={(action) => handleCollabInvite(n, action)}
                        onTransfer={(action) => handleTransfer(n, action)}
                      />
                    ))
                  )}
                </div>

                <div className="border-t border-border-mid px-4 py-3">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-mono text-brand hover:brightness-110 transition-colors"
                  >
                    Ver historial completo →
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {panel && isLoggedIn && (
          <span className="hidden sm:block text-right ml-1.5 leading-tight">
            <span className="block text-[14px] font-bold text-white">{user?.name}</span>
            <span className="block text-[12px] text-secondary">{panel.role}</span>
          </span>
        )}
        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => { setNotifOpen(false); setMenuOpen(o => !o); }}
            aria-label={isLoggedIn ? 'Abrir menú de tu cuenta' : 'Iniciar sesión'}
            aria-expanded={menuOpen}
            className={`relative flex items-center bg-transparent rounded-full cursor-pointer transition-opacity hover:opacity-80 ${isLoggedIn ? 'p-0 border-0' : 'p-2 border border-border-strong text-muted hover:text-soft rounded-lg'}`}
          >
            {isLoggedIn
              ? <PlayerAvatar name={user?.name} src={user?.avatar_url ?? null} size={46} premium={userHasRole(user, 'jugador')} />
              : <User size={18} />}
          </button>

          {menuOpen && (
            <div className={`absolute right-0 top-full mt-2 bg-surface-alt border border-border-strong rounded-xl min-w-56 max-w-[min(20rem,calc(100vw-2rem))] z-50 overflow-hidden shadow-2xl ${isLoggedIn ? 'hidden lg:block' : ''}`}>
              {menuBody}
            </div>
          )}
          {menuOpen && isLoggedIn && createPortal(
            <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px]">
              <div ref={sheetRef} role="dialog" aria-label="Tu cuenta"
                className="glass-nav absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t border-white/10 pt-2.5 pb-[calc(20px+env(safe-area-inset-bottom))]">
                <div className="w-10 h-1.5 rounded-full bg-border-strong mx-auto mb-2" />
                {menuBody}
              </div>
            </div>,
            document.body,
          )}
        </div>
      </div>

      {shareAppOpen && <ShareAppModal onClose={() => setShareAppOpen(false)} />}
      {searchOpen && <HeaderSearch onClose={() => setSearchOpen(false)} />}
    </div>
  )
}

const inviteStatus = (n) => (n.type === 'club_staff_invite' ? n.staff_invite_status : n.collab_status);

function DropdownNotifItem({ n, onNavigate, onFollow, onInvitation, onJoinRequest, onCollabInvite, onTransfer }) {
  const [busy, setBusy] = useState(false);
  const [acceptModal, setAcceptModal] = useState(null); // { players: [], selectedId: '' } | null
  const unread = !n.read;
  // El reclamo lleva "Ver →" solo para admins
  const { user: viewer } = useAuth();
  const isAdminViewer = viewer?.role === 'admin';

  async function wrap(fn) {
    if (busy) return;
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  }

  async function openAcceptModal() {
    if (busy) return;
    setBusy(true);
    try {
      const data = await api.joinRequests.get(n.entity_id);
      const players = data.unlinked_players ?? [];
      const pedido = players.find((p) => p.id === data.requested_player_id);
      setAcceptModal({ players, selectedId: (pedido ?? players[0])?.id ?? '' });
    } catch { /* ignore */ } finally { setBusy(false); }
  }

  async function confirmAccept() {
    if (!acceptModal?.selectedId) return;
    await wrap(() => onJoinRequest('accept', acceptModal.selectedId));
    setAcceptModal(null);
  }

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 border-b border-border-mid last:border-b-0 transition-colors ${unread ? 'bg-brand/5' : ''} ${(n.type === 'admin_message' || n.type === 'premium_claim' || (n.type === 'booking_requested' || n.type === 'booking_decided' || n.type === 'booking_cancelled' || n.type === 'fixed_turn_created' || n.type === 'fixed_turn_absence') || ((n.type === 'club_request' || n.type === 'club_claim') && isAdminViewer) || (isRegistrationNotif(n) && registrationHref(n)) || isFriendlyNotif(n) || (isClaimNotif(n) && claimHref(n)) || (isMatchNotif(n) && matchHref(n)) || isAchievementNotif(n) || n.type === 'commission_due' || n.type.startsWith('club_plan') || n.type === 'club_trial_ending') ? 'cursor-pointer hover:bg-white/5' : ''}`}
      onClick={
        n.type === 'admin_message' ? () => onNavigate('/notifications')
          : n.type === 'club_request' && isAdminViewer ? () => onNavigate('/admin/clubs/requests')
          : n.type === 'club_claim' && isAdminViewer ? () => onNavigate('/admin/clubs/claims')
          // entity_id es el club: lleva directo a su ficha
          : (n.type === 'booking_requested' || n.type === 'booking_decided' || n.type === 'booking_cancelled' || n.type === 'fixed_turn_created' || n.type === 'fixed_turn_absence') ? () => onNavigate(bookingNotifHref(n))
          : n.type === 'premium_claim' ? () => onNavigate('/admin/users')
          : isRegistrationNotif(n) && registrationHref(n) ? () => onNavigate(registrationHref(n))
          : isFriendlyNotif(n) ? () => onNavigate(friendlyHref(n))
          : isClaimNotif(n) && claimHref(n) ? () => onNavigate(claimHref(n))
          : isMatchNotif(n) && matchHref(n) ? () => onNavigate(matchHref(n))
          : isAchievementNotif(n) ? () => onNavigate(achievementHref(viewer?.username))
          : n.type === 'commission_due' ? () => onNavigate('/torneos/cobros')
          : (n.type.startsWith('club_plan') || n.type === 'club_trial_ending') && clubPlanHref(n) ? () => onNavigate(clubPlanHref(n))
          : undefined
      }
    >
      {unread && <div className="shrink-0 mt-2.5 w-1.5 h-1.5 rounded-full bg-brand flex-none" />}
      <div className={`shrink-0 ${unread ? '' : 'ml-[18px]'}`}>
        {n.type === 'friendly_reminder' ? (
          <div className="w-8 h-8 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center text-brand">
            <AlarmClock size={15} />
          </div>
        ) : isMatchNotif(n) ? (
          <div className="w-8 h-8 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center text-brand">
            <CalendarClock size={15} />
          </div>
        ) : isAchievementNotif(n) ? (
          <div className="w-8 h-8 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center text-brand">
            <Award size={15} />
          </div>
        ) : (n.type === 'admin_message' || n.type === 'ownership_received'
          || (n.type === 'club_claim' && n.actor_is_admin) || (n.type === 'club_request' && n.actor_is_admin)) ? (
          // Ícono fijo solo si el actor es el admin que revisó; si es el solicitante se ve su avatar
          <div className="w-8 h-8 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center text-[14px]">
            {n.type === 'ownership_received' ? '👑' : n.type === 'club_claim' ? '🛡️' : n.type === 'club_request' ? '📋' : '📢'}
          </div>
        ) : (
          <div
            className="cursor-pointer"
            onClick={() => n.actor_username && onNavigate(`/u/${n.actor_username}`)}
          >
            <PlayerAvatar name={n.actor_name} src={n.actor_avatar_url} size={32} premium={n.actor_is_premium} />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[12px] text-secondary leading-snug">
          <NotifItemText n={n} onNavigate={onNavigate} />
        </div>
        <div className="text-[10px] font-mono text-dim mt-0.5">{timeAgo(n.created_at)}</div>

        {/* Actions */}
        {n.type === 'follow' && n.actor_username && (
          <button
            onClick={() => wrap(onFollow)}
            disabled={busy}
            className={`mt-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded border cursor-pointer transition-colors disabled:opacity-40 ${
              n.is_following_back
                ? 'border-border-strong text-dim hover:border-danger hover:text-danger'
                : 'border-brand/60 text-brand hover:bg-brand hover:text-base'
            }`}
          >
            {n.is_following_back ? 'Siguiendo' : 'Seguir'}
          </button>
        )}

        {n.type === 'invitation' && (
          n.invitation_status === 'accepted' ? (
            <div className="mt-1.5 text-[10px] font-mono text-green flex items-center gap-1"><Check size={11} strokeWidth={3} /> Aceptada</div>
          ) : n.invitation_status === 'rejected' ? (
            <div className="mt-1.5 text-[10px] font-mono text-dim">Rechazada</div>
          ) : n.invitation_status === 'pending' ? (
            <div className="mt-1.5 flex gap-1.5">
              <button onClick={() => wrap(() => onInvitation('accept'))} disabled={busy}
                className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-brand/60 text-brand hover:bg-brand hover:text-base cursor-pointer transition-colors disabled:opacity-40">
                Aceptar
              </button>
              <button onClick={() => wrap(() => onInvitation('reject'))} disabled={busy}
                className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-border-strong text-dim hover:border-danger hover:text-danger cursor-pointer transition-colors disabled:opacity-40">
                Rechazar
              </button>
            </div>
          ) : null
        )}

        {n.type === 'join_request' && (
          n.request_status === 'accepted' ? (
            <div className="mt-1.5 text-[10px] font-mono text-green flex items-center gap-1"><Check size={11} strokeWidth={3} /> Aceptada</div>
          ) : n.request_status === 'rejected' ? (
            <div className="mt-1.5 text-[10px] font-mono text-dim">Rechazada</div>
          ) : n.request_status === 'pending' ? (
            acceptModal ? (
              <div className="mt-1.5 flex flex-col gap-1.5">
                {acceptModal.players.length === 0 ? (
                  <div className="text-[10px] font-mono text-dim">Sin jugadores sin vincular.</div>
                ) : (
                  <select
                    value={acceptModal.selectedId}
                    onChange={(e) => setAcceptModal(m => ({ ...m, selectedId: e.target.value }))}
                    className="bg-surface border border-border-strong text-white text-[11px] font-mono rounded px-1.5 py-1 cursor-pointer w-full"
                  >
                    {acceptModal.players.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
                <div className="flex gap-1.5">
                  <button onClick={confirmAccept} disabled={busy || !acceptModal.selectedId}
                    className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-brand/60 text-brand hover:bg-brand hover:text-base cursor-pointer transition-colors disabled:opacity-40">
                    {busy ? '...' : 'Confirmar'}
                  </button>
                  <button onClick={() => setAcceptModal(null)} disabled={busy}
                    className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-border-strong text-dim hover:text-white cursor-pointer transition-colors disabled:opacity-40">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-1.5 flex gap-1.5">
                <button onClick={openAcceptModal} disabled={busy}
                  className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-brand/60 text-brand hover:bg-brand hover:text-base cursor-pointer transition-colors disabled:opacity-40">
                  {busy ? '...' : 'Aceptar'}
                </button>
                <button onClick={() => wrap(() => onJoinRequest('reject'))} disabled={busy}
                  className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-border-strong text-dim hover:border-danger hover:text-danger cursor-pointer transition-colors disabled:opacity-40">
                  Rechazar
                </button>
              </div>
            )
          ) : null
        )}

        {(n.type === 'collab_invite' || n.type === 'club_staff_invite') && (
          inviteStatus(n) === 'accepted' ? (
            <div className="mt-1.5 text-[10px] font-mono text-green flex items-center gap-1"><Check size={11} strokeWidth={3} /> Aceptada</div>
          ) : inviteStatus(n) === 'rejected' ? (
            <div className="mt-1.5 text-[10px] font-mono text-dim">Rechazada</div>
          ) : inviteStatus(n) === 'pending' ? (
            <div className="mt-1.5 flex gap-1.5">
              <button onClick={() => wrap(() => onCollabInvite('accept'))} disabled={busy}
                className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-brand/60 text-brand hover:bg-brand hover:text-base cursor-pointer transition-colors disabled:opacity-40">
                Aceptar
              </button>
              <button onClick={() => wrap(() => onCollabInvite('reject'))} disabled={busy}
                className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-border-strong text-dim hover:border-danger hover:text-danger cursor-pointer transition-colors disabled:opacity-40">
                Rechazar
              </button>
            </div>
          ) : null
        )}

        {n.type === 'ownership_transfer' && (
          n.transfer_status === 'accepted' ? (
            <div className="mt-1.5 text-[10px] font-mono text-green flex items-center gap-1"><Check size={11} strokeWidth={3} /> Aceptada</div>
          ) : n.transfer_status === 'rejected' ? (
            <div className="mt-1.5 text-[10px] font-mono text-dim">Rechazada</div>
          ) : n.transfer_status === 'pending' ? (
            <div className="mt-1.5 flex flex-col gap-1">
              <div className="text-[10px] font-mono text-danger/80">Acción irreversible</div>
              <div className="flex gap-1.5">
                <button onClick={() => wrap(() => onTransfer('accept'))} disabled={busy}
                  className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-brand/60 text-brand hover:bg-brand hover:text-base cursor-pointer transition-colors disabled:opacity-40">
                  Aceptar
                </button>
                <button onClick={() => wrap(() => onTransfer('reject'))} disabled={busy}
                  className="text-[10px] font-mono px-2.5 py-0.5 rounded border border-border-strong text-dim hover:border-danger hover:text-danger cursor-pointer transition-colors disabled:opacity-40">
                  Rechazar
                </button>
              </div>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
}
