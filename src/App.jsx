import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Outlet, useParams, useLocation } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import { Titled } from './hooks/useDocumentTitle'
import useScrollToTop from './hooks/useScrollToTop'
import Header       from './components/shared/Header'
import Footer       from './components/shared/Footer'
import Sidebar      from './components/Shell/Sidebar'
import BottomNav    from './components/Shell/BottomNav'
import LiveDockGate from './components/Shell/LiveDockGate'
import { showsBottomNav } from './components/Shell/navConfig'
import InstallPrompt from './components/shared/InstallPrompt'
import Loader       from './components/Loader/Loader'

// La portada y el login se cargan con el bundle inicial: son el punto de
// entrada de casi todas las visitas.
import HomeView     from './components/Home/HomeView'
import LandingView  from './components/Landing/LandingView'
import AuthView     from './components/Auth/AuthView'

// El resto viaja en chunks propios. Antes las 39 rutas colapsaban en un único
// archivo de 1,29 MB, así que un visitante anónimo en /view/:id descargaba y
// compilaba el panel de admin y las pantallas de suscripción.
const GroupView    = lazy(() => import('./components/Group/GroupView'))
const ProfileView  = lazy(() => import('./components/Auth/ProfileView'))
const ProfileHistoryView = lazy(() => import('./components/Auth/ProfileHistoryView'))
const AchievementsView = lazy(() => import('./components/Achievements/AchievementsView'))
const ProfileEditView = lazy(() => import('./components/ProfileEdit/ProfileEditView'))
const ResetPassword = lazy(() => import('./components/Auth/ResetPassword'))
const VerifyEmail   = lazy(() => import('./components/Auth/VerifyEmail'))
const LevelQuizView = lazy(() => import('./components/Auth/LevelQuizView'))
const AdminView           = lazy(() => import('./components/Admin/AdminView'))
const ClubProfileView     = lazy(() => import('./components/Club/ClubProfileView'))
const ClubEditView        = lazy(() => import('./components/Club/ClubEdit/ClubEditView'))
const SolicitarClubView   = lazy(() => import('./components/Club/SolicitarClubView'))
const GroupEditView       = lazy(() => import('./components/Group/GroupEditView'))
const ClubTournamentsView = lazy(() => import('./components/Club/ClubTournamentsView'))
const Setup        = lazy(() => import('./components/Setup/Setup'))
const MainView     = lazy(() => import('./components/Main/Main'))
const ReadonlyView = lazy(() => import('./components/ReadonlyView/ReadonlyView'))
const InviteAccept        = lazy(() => import('./components/Invitations/InviteAccept'))
const NotificationsView   = lazy(() => import('./components/Notifications/NotificationsView'))
const SubscriptionSuccess = lazy(() => import('./components/Subscription/SubscriptionSuccess'))
const SubscriptionFailure = lazy(() => import('./components/Subscription/SubscriptionFailure'))
const SubscriptionPending = lazy(() => import('./components/Subscription/SubscriptionPending'))
const SubscriptionManage  = lazy(() => import('./components/Subscription/SubscriptionManage'))
const NotFoundView = lazy(() => import('./components/NotFound/NotFoundView'))
const FriendliesView  = lazy(() => import('./components/Friendly/FriendliesView'))
const FriendlyCreate  = lazy(() => import('./components/Friendly/FriendlyCreate'))
const FriendlyDetail  = lazy(() => import('./components/Friendly/FriendlyDetail'))
const FriendlyInvite  = lazy(() => import('./components/Friendly/FriendlyInvite'))
const FriendlyEdit    = lazy(() => import('./components/Friendly/FriendlyEdit'))
const TorneosView     = lazy(() => import('./components/Torneos/TorneosView'))
const PadelerosView   = lazy(() => import('./components/Padeleros/PadelerosView'))
const AyudaView      = lazy(() => import('./components/Ayuda/AyudaView'))
const AboutView    = lazy(() => import('./components/Legal/AboutView'))
const MailBajaView = lazy(() => import('./components/Mail/MailBajaView'))
const ClubPanelView = lazy(() => import('./components/ClubPanel/ClubPanelView'))
const ContactView  = lazy(() => import('./components/Legal/ContactView'))
const TermsView    = lazy(() => import('./components/Legal/TermsView'))
const PrivacyView  = lazy(() => import('./components/Legal/PrivacyView'))

// Redirige los enlaces antiguos /readonly/:id a la nueva ruta /view/:id
function RedirectToView() {
  const { id } = useParams()
  return <Navigate to={`/view/${id}`} replace />
}

function RedirectAmistosos() {
  const { search } = useLocation()
  return <Navigate to={new URLSearchParams(search).get('tab') === 'mios' ? '/partidos/mios' : '/partidos'} replace />
}

function Layout() {
  useScrollToTop()
  const { isLoggedIn } = useAuth()
  const { pathname } = useLocation()
  const withNav = isLoggedIn && showsBottomNav(pathname)

  // El degradado de la portada va en la fila entera para llegar de borde a borde.
  const isHome = pathname === '/'
  const isAuth = pathname === '/login' || pathname === '/register'
  // La portada del visitante trae su propia cabecera y ocupa todo el ancho.
  const isLanding = isHome && !isLoggedIn

  return (
    <div className={`min-h-screen flex flex-col ${withNav ? 'pb-[calc(104px+env(safe-area-inset-bottom))] lg:pb-0' : ''} ${isLanding ? 'pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0' : ''}`}>
      {!isLanding && <Header />}

      <div className={`flex-1 flex justify-center ${isHome && !isLanding ? 'home-bg' : ''}`}>
        {isLoggedIn && <Sidebar />}

        <main className={`flex-1 w-full min-w-0 min-h-screen ${isAuth || isLanding ? '' : 'max-w-7xl'} ${isLoggedIn || isLanding ? '' : 'pb-16 xl:pb-0'}`}>
          {/* El Loader reserva 70vh, así que la cabecera no salta cuando entra el chunk. */}
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Footer />

      {/* Va después del pie: su espaciador deja el pie visible sobre la barra. */}
      {isLoggedIn && <LiveDockGate />}

      {isLoggedIn && <BottomNav />}

      {/* Flota sobre el contenido, así que no desplaza nada ni suma CLS. */}
      <InstallPrompt />
    </div>
  )
}

function HomeRoute() {
  const { isLoggedIn } = useAuth()
  return isLoggedIn ? <HomeView /> : <LandingView />
}

function PrivateRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  if (loading) return null
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/club/:id/panel" element={<PrivateRoute><Suspense fallback={null}><ClubPanelView /></Suspense></PrivateRoute>} />
      <Route element={<Layout />}>
        {/* Las rutas con título fijo lo declaran acá con <Titled>. Las que
            dependen de datos (perfil, categoría, torneo, club) lo fijan desde
            la vista con useDocumentTitle, cuando llega el nombre. */}
        <Route path="/"                                          element={<Titled><HomeRoute /></Titled>} />
        <Route path="/login"                                     element={<Titled title="Iniciar sesión"><AuthView mode="login" /></Titled>} />
        <Route path="/register"                                  element={<Titled title="Crear cuenta"><AuthView mode="register" /></Titled>} />
        <Route path="/reset-password/:token"                     element={<Titled title="Restablecer contraseña"><ResetPassword /></Titled>} />
        <Route path="/verify-email/:token"                       element={<Titled title="Verificar email"><VerifyEmail /></Titled>} />
        <Route path="/u/:username"                               element={<ProfileView />} />
        <Route path="/u/:username/partidos"                      element={<ProfileHistoryView mode="partidos" />} />
        <Route path="/u/:username/finales"                       element={<ProfileHistoryView mode="finales" />} />
        <Route path="/u/:username/logros"                        element={<AchievementsView />} />
        <Route path="/u/:username/con/:key"                      element={<ProfileHistoryView mode="con" />} />
        <Route path="/u/:username/contra/:key"                   element={<ProfileHistoryView mode="contra" />} />
        <Route path="/perfil/editar"                            element={<PrivateRoute><Titled title="Editar perfil"><ProfileEditView /></Titled></PrivateRoute>} />
        <Route path="/nivel"                                     element={<PrivateRoute><Titled title="Tu nivel"><LevelQuizView /></Titled></PrivateRoute>} />
        <Route path="/partidos"                                  element={<FriendliesView tab="abiertos" />} />
        <Route path="/partidos/mios"                             element={<PrivateRoute><FriendliesView tab="mios" /></PrivateRoute>} />
        <Route path="/amistosos"                                 element={<RedirectAmistosos />} />
        <Route path="/torneos"                                   element={<Titled title="Torneos"><TorneosView tab="explorar" /></Titled>} />
        <Route path="/torneos/calendario"                        element={<Titled title="Calendario de torneos"><TorneosView tab="calendario" /></Titled>} />
        <Route path="/torneos/mios"                              element={<PrivateRoute><Titled title="Mis torneos"><TorneosView tab="mios" /></Titled></PrivateRoute>} />
        <Route path="/torneos/organizar"                         element={<PrivateRoute><Titled title="Organizar"><TorneosView tab="organizar" /></Titled></PrivateRoute>} />
        <Route path="/torneos/cobros"                            element={<PrivateRoute><Titled title="Cobros"><TorneosView tab="cobros" /></Titled></PrivateRoute>} />
        <Route path="/padeleros"                                 element={<Navigate to="/padeleros/jugadores" replace />} />
        <Route path="/padeleros/jugadores"                       element={<Titled title="Jugadores"><PadelerosView tab="jugadores" /></Titled>} />
        <Route path="/padeleros/organizadores"                   element={<Titled title="Organizadores"><PadelerosView tab="organizadores" /></Titled>} />
        <Route path="/padeleros/clubes"                          element={<Titled title="Clubes"><PadelerosView tab="clubes" /></Titled>} />
        <Route path="/clubes/solicitar"                          element={<PrivateRoute><Titled title="Solicitar club"><SolicitarClubView /></Titled></PrivateRoute>} />
        <Route path="/amistosos/nuevo"                           element={<PrivateRoute><Titled title="Nuevo amistoso"><FriendlyCreate /></Titled></PrivateRoute>} />
        <Route path="/amistoso/:id"                              element={<FriendlyDetail />} />
        <Route path="/amistoso/invitacion/:token"                element={<FriendlyInvite />} />
        <Route path="/amistoso/:id/editar"                       element={<PrivateRoute><FriendlyEdit /></PrivateRoute>} />
        <Route path="/club/:id"                                  element={<ClubProfileView />} />
        <Route path="/club/:id/torneos"                          element={<ClubTournamentsView />} />
        <Route path="/club/:id/editar"                           element={<PrivateRoute><ClubEditView /></PrivateRoute>} />
        <Route path="/view/:id"                                  element={<ReadonlyView />} />
        <Route path="/readonly/:id"                              element={<RedirectToView />} />
        <Route path="/cat/:groupId"                           element={<GroupView />} />
        <Route path="/cat/:groupId/editar"                    element={<PrivateRoute><GroupEditView /></PrivateRoute>} />
        <Route path="/cat/:groupId/torneo/new"            element={<PrivateRoute><Titled title="Nuevo torneo"><Setup /></Titled></PrivateRoute>} />
        <Route path="/cat/:groupId/torneo/:tournamentId"  element={<MainView />} />
        <Route path="/invitacion/:token"                         element={<Titled title="Invitación"><InviteAccept /></Titled>} />
        <Route path="/invitations"                               element={<Navigate to="/notifications" replace />} />
        <Route path="/notifications"                             element={<PrivateRoute><Titled title="Notificaciones"><NotificationsView /></Titled></PrivateRoute>} />
        <Route path="/ayuda"                                     element={<Titled title="Ayuda"><AyudaView /></Titled>} />
        <Route path="/mails/baja"                                element={<Titled title="Mails desactivados"><MailBajaView /></Titled>} />
        <Route path="/faq"                                       element={<Navigate to="/ayuda" replace />} />
        <Route path="/tutorial"                                  element={<Navigate to="/ayuda" replace />} />
        <Route path="/sobre-nosotros"                            element={<Titled title="Sobre nosotros"><AboutView /></Titled>} />
        <Route path="/contacto"                                  element={<Titled title="Contacto"><ContactView /></Titled>} />
        <Route path="/terminos"                                  element={<Titled title="Términos y condiciones"><TermsView /></Titled>} />
        <Route path="/privacidad"                                element={<Titled title="Política de privacidad"><PrivacyView /></Titled>} />
        <Route path="/admin"                                     element={<AdminRoute><Titled title="Administración"><AdminView tab="resumen" /></Titled></AdminRoute>} />
        <Route path="/admin/users"                               element={<AdminRoute><Titled title="Usuarios · Admin"><AdminView tab="usuarios" /></Titled></AdminRoute>} />
        <Route path="/admin/tournaments"                         element={<AdminRoute><Titled title="Torneos · Admin"><AdminView tab="torneos" /></Titled></AdminRoute>} />
        <Route path="/admin/notifications"                       element={<AdminRoute><Titled title="Notificaciones · Admin"><AdminView tab="notificaciones" /></Titled></AdminRoute>} />
        <Route path="/admin/clubs"                               element={<AdminRoute><Titled title="Clubes · Admin"><AdminView tab="clubes" section="lista" /></Titled></AdminRoute>} />
        <Route path="/admin/clubs/requests"                      element={<AdminRoute><Titled title="Solicitudes de clubes · Admin"><AdminView tab="clubes" section="solicitudes" /></Titled></AdminRoute>} />
        <Route path="/admin/clubs/claims"                        element={<AdminRoute><Titled title="Reclamos de clubes · Admin"><AdminView tab="clubes" section="reclamos" /></Titled></AdminRoute>} />
        <Route path="/admin/clubs/locations"                     element={<AdminRoute><Titled title="Ubicaciones de clubes · Admin"><AdminView tab="clubes" section="ubicaciones" /></Titled></AdminRoute>} />
        <Route path="/admin/clubs/plan"                          element={<AdminRoute><Titled title="Plan Club · Admin"><AdminView tab="clubes" section="plan" /></Titled></AdminRoute>} />
        <Route path="/subscription/success"                      element={<PrivateRoute><Titled title="Suscripción"><SubscriptionSuccess /></Titled></PrivateRoute>} />
        <Route path="/subscription/failure"                      element={<PrivateRoute><Titled title="Suscripción"><SubscriptionFailure /></Titled></PrivateRoute>} />
        <Route path="/subscription/pending"                      element={<PrivateRoute><Titled title="Suscripción"><SubscriptionPending /></Titled></PrivateRoute>} />
        <Route path="/subscription/manage"                       element={<PrivateRoute><Titled title="Suscripción"><SubscriptionManage /></Titled></PrivateRoute>} />
        <Route path="*"                                          element={<Titled title="Página no encontrada"><NotFoundView /></Titled>} />
      </Route>
    </Routes>
  )
}