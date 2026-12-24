import { clearUser } from './auth'

const BASE = import.meta.env.VITE_API_URL ?? ''

async function handleAuth401(method, path, retry, replay) {
  if (!(retry && path !== '/auth/refresh' && path !== '/auth/login')) return null
  const refreshed = await fetch(`${BASE}/api/auth/refresh`, {
    method: 'POST', credentials: 'include',
  })
  if (refreshed.ok) return replay()
  clearUser()
  // En el chequeo de inicio (/auth/me) limpiar sin redirigir
  if (path !== '/auth/me') {
    const p = window.location.pathname
    if (p !== '/login' && p !== '/register' && !p.startsWith('/reset-password/')) {
      window.location.href = '/login?expired=1'
    }
  }
  throw new Error('Sesión expirada')
}

async function req(method, path, body, retry = true) {
  const hasBody = body !== undefined
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    // Sólo se declara el tipo cuando hay cuerpo que describir. Mandarlo
    // siempre sacaba a los GET de la lista segura de CORS y les anteponía un
    // OPTIONS: 360 ms medidos antes de cada lectura, con la caché de preflight
    // en los 5 s que asume el navegador por defecto.
    headers:     hasBody ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: hasBody ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401) {
    const replayed = await handleAuth401(method, path, retry, () => req(method, path, body, false))
    if (replayed !== null) return replayed
  }

  const data = await res.json()
  if (!res.ok) {
    const err = new Error(data.error ?? 'Error desconocido')
    err.data   = data
    err.status = res.status
    throw err
  }
  return data
}

async function reqMultipart(method, path, formData, retry = true) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    credentials: 'include',
    body: formData,
  })

  if (res.status === 401) {
    const replayed = await handleAuth401(method, path, retry, () => reqMultipart(method, path, formData, false))
    if (replayed !== null) return replayed
  }

  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Error desconocido')
  return data
}

function imageForm(file, extraFields = {}) {
  const fd = new FormData()
  fd.append('image', file)
  for (const [k, v] of Object.entries(extraFields)) {
    if (v !== undefined && v !== null && v !== '') fd.append(k, v)
  }
  return fd
}

// Los endpoints del cuadro eligen el de plata con ?copa=plata.
const copaQ = (cup) => (cup === 'plata' ? '?copa=plata' : '')

const qs = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')).toString()
const placeQs = (place = {}) => (place?.province_id ? `&province_id=${place.province_id}${place.locality ? `&locality=${encodeURIComponent(place.locality)}` : ''}` : '')

export const api = {
  auth: {
    register:       (body) => req('POST', '/auth/register', body),
    login:          (body) => req('POST', '/auth/login',    body),
    google:         (cred) => req('POST', '/auth/google',   { credential: cred }),
    me:             ()     => req('GET',  '/auth/me'),
    profile:        ()     => req('GET',  '/auth/me/profile'),
    connectGoogle:  (cred) => req('POST', '/auth/me/google', { credential: cred }),
    disconnectGoogle: ()   => req('DELETE', '/auth/me/google'),
    logout:         ()     => req('POST', '/auth/logout'),
    search:         (q)    => req('GET',  `/auth/search?q=${encodeURIComponent(q)}`),
    forgotPassword: (email)       => req('POST',  '/auth/forgot-password',  { email }),
    resetPassword:  (token, pass) => req('POST',  '/auth/reset-password',   { token, password: pass }),
    verifyEmail:        (token) => req('POST', '/auth/verify-email',        { token }),
    resendVerification: (email) => req('POST', '/auth/resend-verification', { email }),
    suggestUsername:    (name)     => req('GET', `/auth/suggest-username?name=${encodeURIComponent(name)}`),
    checkUsername:      (username) => req('GET', `/auth/username-available?username=${encodeURIComponent(username)}`),
    updateMe:       (body)        => req('PATCH', '/auth/me', body),
    uploadAvatar:   (file)        => reqMultipart('POST',   '/auth/me/avatar', imageForm(file)),
    deleteAvatar:   ()            => req('DELETE', '/auth/me/avatar'),
    deleteMe:       (password)    => req('DELETE', '/auth/me', password ? { password } : {}),
  },
  // Portada del visitante: actividad, próximas jornadas, inscripciones y totales en una sola petición.
  home: {
    get: () => req('GET', '/home'),
    calendar: (from, to) => req('GET', `/home/calendar?from=${from}&to=${to}`),
  },
  groups: {
    list:          ()         => req('GET',    '/groups'),
    search:        (q)        => req('GET',    `/groups/search?q=${encodeURIComponent(q)}`),
    nearby:        (lat, lon, radius = 20) => req('GET', `/groups/nearby?lat=${lat}&lon=${lon}&radius=${radius}`),
    participating: ()         => req('GET',    '/groups/participating'),
    collaborating: ()         => req('GET',    '/groups/collaborating'),
    get:           (id)       => req('GET',    `/groups/${id}`),
    // Metadata mínima (nombre, emojis, permisos): una sola consulta en el
    // backend, frente a las ~10 de groups.get. Para vistas que sólo necesitan
    // encabezar con el nombre de la categoría.
    meta:          (id)       => req('GET',    `/groups/${id}/meta`),
    history:       (id)       => req('GET',    `/groups/${id}/history`),
    create:        (body)     => req('POST',   '/groups', body),
    update:        (id, b)    => req('PUT',    `/groups/${id}`, b),
    delete:        (id)       => req('DELETE', `/groups/${id}`),
    ficha:         (groupId, userId) => req('GET', `/groups/${groupId}/players/${userId}/ficha`),
    byUsername:    (username, source) => req('GET', `/groups/user/${username}${source && source !== 'todos' ? `?source=${source}` : ''}`),
    matchesByUsername: (username) => req('GET', `/groups/user/${username}/matches`),
    favorites:     ()         => req('GET',    '/groups/favorites'),
    favorite:      (id)       => req('POST',   `/groups/${id}/favorite`),
    unfavorite:    (id)       => req('DELETE', `/groups/${id}/favorite`),
  },
  clubs: {
    list:        (q = '')      => req('GET',    `/clubs?q=${encodeURIComponent(q)}`),
    nearby:      (lat, lon, radius = 20) => req('GET', `/clubs/nearby?lat=${lat}&lon=${lon}&radius=${radius}`),
    browse:      (q = '', place = {}) => req('GET', `/clubs?stats=1&limit=100&q=${encodeURIComponent(q)}${placeQs(place)}`),
    nearbyStats: (lat, lon)    => req('GET',    `/clubs/nearby?lat=${lat}&lon=${lon}&radius=20&stats=1`),
    get:         (id)          => req('GET',    `/clubs/${id}`),
    events:      (id)          => req('GET',    `/clubs/${id}/events`),
    create:      (body)        => req('POST',   '/clubs', body),
    update:      (id, body)    => req('PUT',    `/clubs/${id}`, body),
    delete:      (id)          => req('DELETE', `/clubs/${id}`),
    uploadPhoto: (id, file)    => reqMultipart('POST', `/clubs/${id}/photo`, imageForm(file)),
    deletePhoto: (id)          => req('DELETE', `/clubs/${id}/photo`),
    uploadHeader: (id, file)   => reqMultipart('POST', `/clubs/${id}/header`, imageForm(file)),
    deleteHeader: (id)         => req('DELETE', `/clubs/${id}/header`),
    gallery: {
      upload: (id, file)        => reqMultipart('POST', `/clubs/${id}/photos`, imageForm(file)),
      remove: (id, photoId)     => req('DELETE', `/clubs/${id}/photos/${photoId}`),
    },
    follow:   (id)             => req('POST',   `/clubs/${id}/follow`),
    unfollow: (id)             => req('DELETE', `/clubs/${id}/follow`),
    requests: {
      create:  (body)          => req('POST',  '/clubs/requests', body),
      createWithClaim: (formData) => reqMultipart('POST', '/clubs/requests', formData),
      list:    (status = 'pending') => req('GET', `/clubs/requests?status=${status}`),
      respond: (id, action, extra) => req('PATCH', `/clubs/requests/${id}`, { action, ...(extra ?? {}) }),
    },
    // Reclamo de propiedad de un club (identidad, no un cambio de dato -- ver requests arriba).
    claim: (id, formData) => reqMultipart('POST', `/clubs/${id}/claim`, formData),
    claims: {
      list:    (status = 'pending') => req('GET', `/clubs/claims?status=${status}`),
      respond: (id, action, rejectionReason) =>
        req('PATCH', `/clubs/claims/${id}`, { action, ...(rejectionReason ? { rejection_reason: rejectionReason } : {}) }),
    },
    // Canchas del club: las mutaciones devuelven la fila o la lista, sin refetch (GET /courts tiene caché de 10s)
    courts: {
      list:   (clubId)              => req('GET',    `/clubs/${clubId}/courts`),
      create: (clubId, body)        => req('POST',   `/clubs/${clubId}/courts`, body),
      update: (clubId, courtId, b)  => req('PUT',    `/clubs/${clubId}/courts/${courtId}`, b),
      remove: (clubId, courtId)     => req('DELETE', `/clubs/${clubId}/courts/${courtId}`),
      move:   (clubId, courtId, direction) => req('PATCH', `/clubs/${clubId}/courts/${courtId}/move`, { direction }),
    },
    pricing: {
      save: (clubId, body) => req('PUT', `/clubs/${clubId}/pricing`, body),
    },
    agenda:          (clubId, date) => req('GET',   `/clubs/${clubId}/agenda?date=${date}`),
    bookingSettings: (clubId, body) => req('PATCH', `/clubs/${clubId}/booking-settings`, body),
    shop:            (clubId)       => req('GET',   `/clubs/${clubId}/shop`),
    shopConfig:      (clubId, body) => req('PUT',   `/clubs/${clubId}/shop/config`, body),
    planRequest:     (clubId, body) => req('POST',  `/clubs/${clubId}/plan-request`, body),
    bar: {
      get:       (clubId)                 => req('GET',    `/clubs/${clubId}/bar`),
      tab:       (clubId, tabId)          => req('GET',    `/clubs/${clubId}/bar/tabs/${tabId}`),
      open:      (clubId, body)           => req('POST',   `/clubs/${clubId}/bar/tabs`, body),
      update:    (clubId, tabId, body)    => req('PATCH',  `/clubs/${clubId}/bar/tabs/${tabId}`, body),
      addItems:  (clubId, tabId, items)   => req('POST',   `/clubs/${clubId}/bar/tabs/${tabId}/items`, { items }),
      voidItem:  (clubId, tabId, itemId)  => req('DELETE', `/clubs/${clubId}/bar/tabs/${tabId}/items/${itemId}`),
      setPart:   (clubId, tabId, itemId, part) => req('PATCH', `/clubs/${clubId}/bar/tabs/${tabId}/items/${itemId}`, { part }),
      openCourt: (clubId, body)           => req('POST',   `/clubs/${clubId}/bar/court-tabs`, body),
      summary:   (clubId)                 => req('GET',    `/clubs/${clubId}/bar/summary`),
      cancel:    (clubId, tabId)          => req('POST',   `/clubs/${clubId}/bar/tabs/${tabId}/cancel`),
      pay:       (clubId, tabId, body)    => req('POST',   `/clubs/${clubId}/bar/tabs/${tabId}/payments`, body),
      delivered: (clubId, itemIds)        => req('POST',   `/clubs/${clubId}/bar/kitchen/delivered`, { item_ids: itemIds }),
    },
    cash: {
      get:      (clubId)                  => req('GET',  `/clubs/${clubId}/cash`),
      open:     (clubId, body)            => req('POST', `/clubs/${clubId}/cash/open`, body),
      movement: (clubId, body)            => req('POST', `/clubs/${clubId}/cash/movements`, body),
      sale:     (clubId, body)            => req('POST', `/clubs/${clubId}/cash/sales`, body),
      close:    (clubId, sessionId, body) => req('POST', `/clubs/${clubId}/cash/sessions/${sessionId}/close`, body),
      history:  (clubId, { register, before } = {}) => req('GET', `/clubs/${clubId}/cash/history?${new URLSearchParams({ ...(register ? { register } : {}), ...(before ? { before } : {}) })}`),
    },
    products: {
      create:      (clubId, body)     => req('POST',   `/clubs/${clubId}/products`, body),
      update:      (clubId, id, body) => req('PUT',    `/clubs/${clubId}/products/${id}`, body),
      uploadPhoto: (clubId, id, file) => reqMultipart('POST', `/clubs/${clubId}/products/${id}/photo`, imageForm(file)),
      deletePhoto: (clubId, id)       => req('DELETE', `/clubs/${clubId}/products/${id}/photo`),
    },
    closures: {
      list:   (clubId)       => req('GET',    `/clubs/${clubId}/closures`),
      create: (clubId, body) => req('POST',   `/clubs/${clubId}/closures`, body),
      remove: (clubId, cid)  => req('DELETE', `/clubs/${clubId}/closures/${cid}`),
    },
    reports: (clubId, { from, to, detail } = {}) => req('GET', `/clubs/${clubId}/reports?${qs({ from, to, detail })}`),
    customers: {
      list:   (clubId)            => req('GET',  `/clubs/${clubId}/customers`),
      moves:  (clubId, cid)       => req('GET',  `/clubs/${clubId}/customers/${cid}/moves`),
      create: (clubId, body)      => req('POST', `/clubs/${clubId}/customers`, body),
      update: (clubId, cid, body) => req('PUT',  `/clubs/${clubId}/customers/${cid}`, body),
      pay:    (clubId, cid, body) => req('POST', `/clubs/${clubId}/customers/${cid}/payments`, body),
    },
    stock: {
      get:            (clubId)            => req('GET',  `/clubs/${clubId}/stock`),
      ledger:         (clubId, sid)       => req('GET',  `/clubs/${clubId}/suppliers/${sid}/ledger`),
      adjust:         (clubId, pid, body) => req('POST', `/clubs/${clubId}/products/${pid}/adjust`, body),
      createSupplier: (clubId, body)      => req('POST', `/clubs/${clubId}/suppliers`, body),
      updateSupplier: (clubId, sid, body) => req('PUT',  `/clubs/${clubId}/suppliers/${sid}`, body),
      purchase:       (clubId, body)      => req('POST', `/clubs/${clubId}/purchases`, body),
      paySupplier:    (clubId, sid, body) => req('POST', `/clubs/${clubId}/suppliers/${sid}/payments`, body),
    },
    fixedTurns: {
      list:    (clubId)                       => req('GET',    `/clubs/${clubId}/fixed-turns`),
      preview: (clubId, body)                 => req('POST',   `/clubs/${clubId}/fixed-turns`, { ...body, preview: true }),
      create:  (clubId, body)                 => req('POST',   `/clubs/${clubId}/fixed-turns`, body),
      update:  (clubId, turnId, body)         => req('PATCH',  `/clubs/${clubId}/fixed-turns/${turnId}`, body),
      date:    (clubId, turnId, date, action) => req('POST',   `/clubs/${clubId}/fixed-turns/${turnId}/dates/${date}`, { action }),
      end:     (clubId, turnId)               => req('DELETE', `/clubs/${clubId}/fixed-turns/${turnId}`),
    },
    staff: {
      list:         (clubId)               => req('GET',    `/clubs/${clubId}/staff`),
      invite:       (clubId, body)         => req('POST',   `/clubs/${clubId}/staff/invites`, body),
      resend:       (clubId, inviteId)     => req('POST',   `/clubs/${clubId}/staff/invites/${inviteId}/resend`),
      cancelInvite: (clubId, inviteId)     => req('DELETE', `/clubs/${clubId}/staff/invites/${inviteId}`),
      update:       (clubId, userId, perms) => req('PATCH', `/clubs/${clubId}/staff/${userId}`, { perms }),
      remove:       (clubId, userId)       => req('DELETE', `/clubs/${clubId}/staff/${userId}`),
      respond:      (inviteId, action)     => req('PATCH',  `/club-staff-invites/${inviteId}`, { action }),
    },
    bookings: {
      list:         (clubId, from, to) => req('GET',  `/clubs/${clubId}/bookings?from=${from}&to=${to}`),
      create:       (clubId, body)     => req('POST', `/clubs/${clubId}/bookings`, body),
      createManual: (clubId, body)     => req('POST', `/clubs/${clubId}/bookings/manual`, body),
      markBalancePaid: (clubId, groupId) => req('PATCH', `/clubs/${clubId}/bookings/${groupId}`, { balance_paid: true }),
      manage:       (clubId, range = {}) => req('GET',   `/clubs/${clubId}/bookings/manage${range.from ? `?from=${range.from}&to=${range.to}` : ''}`),
      calendar:     (clubId, from, to) => req('GET',   `/clubs/${clubId}/bookings/calendar?from=${from}&to=${to}`),
      occupancy:    (clubId)           => req('GET',   `/clubs/${clubId}/bookings/occupancy`),
      decide:       (clubId, groupId, body) => req('PATCH', `/clubs/${clubId}/bookings/${groupId}`, body),
    },
    // Vincular Mercado Pago del club (Premium): connect devuelve la URL de MP a la que redirigir.
    mercadopago: {
      connect:    (clubId) => req('GET',    `/clubs/${clubId}/mercadopago/connect`),
      disconnect: (clubId) => req('DELETE', `/clubs/${clubId}/mercadopago`),
    },
  },
  // "Mis reservas" cruza todos los clubes: no vive bajo /clubs/:id
  bookings: {
    mine:       ()               => req('GET',   '/bookings/mine'),
    cancelMine: (groupId, body)  => req('PATCH', `/bookings/mine/${groupId}`, body),
    fixed:       ()              => req('GET',    '/bookings/fixed'),
    absence:     (turnId, date)  => req('POST',   `/bookings/fixed/${turnId}/absence`, { date }),
    undoAbsence: (turnId, date)  => req('DELETE', `/bookings/fixed/${turnId}/absence/${date}`),
  },
  players: {
    search:               (q, groupId, mine) => req('GET', `/players?q=${encodeURIComponent(q)}${groupId ? `&groupId=${groupId}` : ''}${mine ? '&mine=true' : ''}`),
    byGroup:              (groupId) => req('GET', `/players/group/${groupId}`),
    resolve:              (name, groupId, tournamentId) => req('POST', '/players/resolve', { name, groupId, tournamentId }),
    rename:               (id, name, groupId) => req('PATCH',  `/players/${id}`, { name, groupId }),
    removeFromTournament: (pId, tId)      => req('DELETE', `/players/${pId}/tournament/${tId}`),
    // Disponibilidad y WhatsApp de un jugador en un torneo: los edita el organizador.
    datos:                (pId, tId, body) => req('PATCH', `/players/${pId}/tournament/${tId}/datos`, body),
    removeFromGroup:      (pId, gId)      => req('DELETE', `/players/${pId}/group/${gId}`),
    unlink:               (pId, gId)      => req('DELETE', `/players/${pId}/group/${gId}/link`),
  },
  tournaments: {
    get:         (id)   => req('GET',    `/tournaments/${id}`),
    search:      (q)    => req('GET',    `/tournaments/search?q=${encodeURIComponent(q)}`),
    create:      (body) => req('POST',   '/tournaments', body),
    update:      (id,b) => req('PATCH',  `/tournaments/${id}`, b),
    delete:      (id)   => req('DELETE', `/tournaments/${id}`),
    resetScores: (id)   => req('DELETE', `/tournaments/${id}/matches`),
    uploadFlyer: (id, file) => reqMultipart('POST', `/tournaments/${id}/flyer`, imageForm(file)),
    deleteFlyer: (id)   => req('DELETE', `/tournaments/${id}/flyer`),
    liveStart:    (id, body)   => req('POST',   `/tournaments/${id}/live`, body),
    liveOps:      (id, eId, ops) => req('PATCH', `/tournaments/${id}/live/${eId}`, { ops }),
    liveCancel:   (id, eId)    => req('DELETE', `/tournaments/${id}/live/${eId}`),
    schedule:     (id)         => req('POST',   `/tournaments/${id}/schedule`),
    bracket:      (id)         => req('POST',   `/tournaments/${id}/bracket`),
    playoffs:     (id)         => req('POST',   `/tournaments/${id}/playoffs`),
    updateBracket:(id, mId, b, cup) => req('PATCH',  `/tournaments/${id}/bracket/${mId}${copaQ(cup)}`, b),
    setBracket:   (id, b, cup)     => req('PATCH',  `/tournaments/${id}/bracket${copaQ(cup)}`, { bracket: b }),
    deleteBracket:(id)         => req('DELETE', `/tournaments/${id}/bracket`),
    clearBracketMatch: (id, mId, cup) => req('DELETE', `/tournaments/${id}/bracket/${mId}${copaQ(cup)}`),
    programarCruce:    (id, mId, body, cup) => req('PATCH', `/tournaments/${id}/bracket/${mId}/programar${copaQ(cup)}`, body),
    // Copa: propuesta de cruces y armado de los cuadros de oro y plata.
    copaCuadro: {
      propuesta: (id)              => req('POST', `/tournaments/${id}/copa/cuadro`),
      armar:     (id, oro, plata)  => req('PUT',  `/tournaments/${id}/copa/cuadro`, { oro, plata }),
    },
    // Liga por fechas: armar, cambiar y deshacer una fecha.
    fechas: {
      create: (id, body)         => req('POST',   `/tournaments/${id}/fechas`, body),
      update: (id, number, body) => req('PUT',    `/tournaments/${id}/fechas/${number}`, body),
      delete: (id, number)       => req('DELETE', `/tournaments/${id}/fechas/${number}`),
    },
    // Copa: grupos (la API los llama zonas) y premios.
    zonas: {
      sorteo: (id, cabezas)            => req('POST',   `/tournaments/${id}/zonas/sorteo`, { cabezas }),
      save:   (id, assignment, cabezas) => req('PUT',    `/tournaments/${id}/zonas`, { assignment, cabezas }),
      undo:   (id)                     => req('DELETE', `/tournaments/${id}/zonas`),
    },
    prizes: {
      save:   (id, prizes)             => req('PUT',   `/tournaments/${id}/prizes`, { prizes }),
      winner: (id, prizeId, body)      => req('PATCH', `/tournaments/${id}/prizes/${prizeId}/winner`, body),
    },
  },
  matches: {
    create: (body)   => req('POST',   '/matches',       body),
    update: (id, b)  => req('PUT',    `/matches/${id}`, b),
    delete: (id)     => req('DELETE', `/matches/${id}`),
  },
  // Fixture: partidos con equipos, cancha y hora, todavía sin resultado.
  scheduled: {
    create: (body)   => req('POST',   '/scheduled',       body),
    update: (id, b)  => req('PATCH',  `/scheduled/${id}`, b),
    delete: (id)     => req('DELETE', `/scheduled/${id}`),
  },
  pairs: {
    create: (body)   => req('POST',   '/pairs',       body),
    update: (id, b)  => req('PUT',    `/pairs/${id}`, b),
    delete: (id)     => req('DELETE', `/pairs/${id}`),
    withdraw: (id)   => req('POST',   `/pairs/${id}/withdraw`),
  },
  readonly: {
    get: (id) => req('GET', `/readonly/${id}`),
  },
  // Las invitaciones se listan y se resuelven desde las notificaciones, así que
  // acá sólo quedan las que se usan: mandar, responder y cancelar.
  invitations: {
    send:   (playerId, groupId, identifier) => req('POST', '/invitations', { playerId, groupId, identifier }),
    // Link para quien todavía no tiene cuenta: se acepta desde /invitacion/:token
    createLink: (playerId, groupId) => req('POST', '/invitations', { playerId, groupId, link: true }),
    respond:(id, action)                 => req('PATCH',  `/invitations/${id}`, { action }),
    cancel: (id)                         => req('DELETE', `/invitations/${id}`),
  },
  padeleros: {
    players:    ()         => req('GET', '/padeleros/players'),
    organizers: (lat, lon, place = {}) => req('GET', `/padeleros/organizers?${lat != null ? `lat=${lat}&lon=${lon}` : ''}${placeQs(place)}`),
  },

  follows: {
    follow:    (username) => req('POST',   `/follows/${username}`),
    unfollow:  (username) => req('DELETE', `/follows/${username}`),
    followers: (username) => req('GET',    `/follows/${username}/followers`),
    following: (username) => req('GET',    `/follows/${username}/following`),
    contacts:  ()         => req('GET',    '/follows/contacts'),
  },
  notifications: {
    list:        (limit = 30, offset = 0) => req('GET',   `/notifications?limit=${limit}&offset=${offset}`),
    count:       ()                        => req('GET',   '/notifications/count'),
    markAllRead: ()                        => req('PATCH', '/notifications/read-all'),
    markRead:    (id)                      => req('PATCH', `/notifications/${id}/read`),
  },
  subscriptions: {
    me:       ()                => req('GET',  '/subscriptions/me'),
    checkout: (plan, billing_period) => req('POST', '/subscriptions/checkout', { plan, billing_period }),
    sync:     (preapprovalId)   => req('GET',  `/subscriptions/sync${preapprovalId ? `?preapproval_id=${encodeURIComponent(preapprovalId)}` : ''}`),
    claimStart:  (mp_email)     => req('POST', '/subscriptions/claim/start', { mp_email }),
    claimVerify: (code)         => req('POST', '/subscriptions/claim/verify', { code }),
    cancel:   ()                => req('POST', '/subscriptions/cancel'),
  },
  admin: {
    overview:      ()                       => req('GET',  '/admin/overview'),
    timeseries:    (days = 30)              => req('GET',  `/admin/timeseries?days=${days}`),
    users:         (params = {})            => req('GET',  `/admin/users?${qs(params)}`),
    user:          (id)                     => req('GET',  `/admin/users/${id}`),
    tournaments:   (params = {})            => req('GET',  `/admin/tournaments?${qs(params)}`),
    clubs:         (params = {})            => req('GET',  `/admin/clubs?${qs(params)}`),
    clubLocations: ()                       => req('GET',  '/admin/clubs/locations'),
    saveClubLocations: (items)              => req('PATCH', '/admin/clubs/locations', { items }),
    confirmClubLocations: (ids)             => req('POST', '/admin/clubs/locations/confirm', ids ? { ids } : {}),
    setClubLocation: (id, place)            => req('PATCH', `/admin/clubs/${id}/location`, place),
    grantPremium:  (userId, duration_days, preapproval_id, plan) => req('POST', `/admin/users/${userId}/grant-premium`, { duration_days, preapproval_id, plan }),
    extendPlan:    (userId, days)           => req('POST', `/admin/users/${userId}/extend-plan`, { days }),
    renewPlan:     (userId)                 => req('POST', `/admin/users/${userId}/extend-plan`, { renew: true }),
    grantClubPlan: (userId, body)           => req('POST', `/admin/users/${userId}/grant-club-plan`, body),
    clubPlanRequests: (status)              => req('GET', `/admin/club-plan-requests${status ? `?status=${status}` : ''}`),
    dismissClubPlanRequest: (id)            => req('PATCH', `/admin/club-plan-requests/${id}`, { status: 'dismissed' }),
    assignClubPlanRequest: (id, clubId)     => req('PATCH', `/admin/club-plan-requests/${id}/club`, { club_id: clubId }),
    revokePremium: (userId)                 => req('POST', `/admin/users/${userId}/revoke-premium`),
    deleteUser:    (userId)                 => req('DELETE', `/admin/users/${userId}`),
    setGender:     (userId, gender)         => req('PATCH', `/admin/users/${userId}/gender`, { gender }),
    allowUsernameChange: (userId)           => req('POST', `/admin/users/${userId}/allow-username-change`),
    broadcast:     (body)                   => req('POST', '/admin/broadcast', body),
    estimate:      (segment)                => req('POST', '/admin/broadcast/estimate', segment),
    testBroadcast: (body)                   => req('POST', '/admin/broadcast/test', body),
    broadcasts:    ({ page = 1, limit = 20 } = {}) =>
      req('GET', `/admin/broadcasts?page=${page}&limit=${limit}`),
  },
  // Inscripción a torneos (routes/registrations.js del back).
  payments: {
    mp:         () => req('GET',    '/payments/mp'),
    connect:    (back) => req('GET', `/payments/mp/connect${back ? `?back=${encodeURIComponent(back)}` : ''}`),
    disconnect: () => req('DELETE', '/payments/mp/connect'),
    summary:    () => req('GET',    '/payments/summary'),
    settlements: () => req('GET',   '/payments/settlements'),
    settlementCheckout: (id) => req('POST', `/payments/settlements/${id}/checkout`),
  },
  registrations: {
    create: (body)          => req('POST',  '/registrations', body),
    mine:   (tournamentId)  => req('GET',   `/registrations/mine/${tournamentId}`),
    availability: (id, availability) => req('PATCH', `/registrations/${id}/availability`, { availability }),
    // Datos del jugador: availability, whatsapp, whatsapp_visible y los del compañero sin cuenta.
    datos:  (id, body)      => req('PATCH', `/registrations/${id}/availability`, body),
    mineAll: ()             => req('GET',   '/registrations/mine'),
    cancel: (id)            => req('POST',  `/registrations/${id}/cancel`),
    checkout: (id)          => req('POST',  `/registrations/${id}/checkout`),
    list:   (tournamentId)  => req('GET',   `/registrations/tournament/${tournamentId}`),
    decide: (id, action, reason) => req('PATCH', `/registrations/${id}`, { action, reason }),
    paid:   (id, paid)      => req('PATCH', `/registrations/${id}/paid`, { paid }),
    refundAll: (tournamentId) => req('POST', `/registrations/tournament/${tournamentId}/refund-all`),
  },
  joinRequests: {
    send:     (tournamentId, playerId) => req('POST',  '/join-requests', { tournamentId, playerId }),
    myStatus: (tournamentId)          => req('GET',   `/join-requests/my-status/${tournamentId}`),
    get:      (id)                    => req('GET',   `/join-requests/${id}`),
    accept:   (id, playerId)          => req('PATCH', `/join-requests/${id}`, { action: 'accept', playerId }),
    reject:   (id)                    => req('PATCH', `/join-requests/${id}`, { action: 'reject' }),
  },
  collaborators: {
    invite:        (groupId, body)    => req('POST',   `/groups/${groupId}/collaborators/invites`, body),
    respondInvite: (id, action)       => req('PATCH',  `/collaborator-invites/${id}`, { action }),
    remove:        (groupId, userId)  => req('DELETE', `/groups/${groupId}/collaborators/${userId}`),
    leave:         (groupId)          => req('DELETE', `/groups/${groupId}/collaborators/me`),
  },
  transfers: {
    start:   (groupId, body)          => req('POST',   `/groups/${groupId}/transfer`, body),
    respond: (id, action)             => req('PATCH',  `/ownership-transfers/${id}`, { action }),
    cancel:  (groupId)                => req('DELETE', `/groups/${groupId}/transfer`),
  },
  invites: {
    resolve: (token)                  => req('POST', '/invites/resolve', { token }),
    accept:  (token)                  => req('POST', '/invites/accept',  { token }),
  },
  // Resumen del usuario logueado (routes/me.js del back): números del perfil y contadores.
  me: {
    summary: () => req('GET', '/me/summary'),
    live:    () => req('GET', '/me/live'),
    achievements: () => req('GET', '/me/achievements'),
    tournaments: () => req('GET', '/me/tournaments'),
    organize:    () => req('GET', '/me/organize'),
    agenda:  (from, to) => req('GET', `/me/agenda${from ? `?from=${from}${to ? `&to=${to}` : ''}` : ''}`),
    clubPlan: () => req('GET', '/me/club-plan'),
    clubPlanRequest: (body) => req('POST', '/me/club-plan-request', body),
  },
  // Amistosos (routes/friendlies.js del back). `t` es el token de un partido visible solo por link.
  friendlies: {
    list:       (params = {}) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')).toString()
      return req('GET', `/friendlies${qs ? `?${qs}` : ''}`)
    },
    localities: ()                       => req('GET',    '/friendlies/localities'),
    mine:       ()                       => req('GET',    '/friendlies/mine'),
    get:        (id, t)                  => req('GET',    `/friendlies/${id}${t ? `?t=${encodeURIComponent(t)}` : ''}`),
    create:     (body)                   => req('POST',   '/friendlies', body),
    update:     (id, body)               => req('PATCH',  `/friendlies/${id}`, body),
    cancel:     (id)                     => req('POST',   `/friendlies/${id}/cancel`),
    remove:     (id)                     => req('DELETE', `/friendlies/${id}`),
    join:       (id, body)               => req('POST',   `/friendlies/${id}/join`, body),
    leave:      (id)                     => req('POST',   `/friendlies/${id}/leave`),
    updateMe:   (id, body)               => req('PATCH',  `/friendlies/${id}/me`, body),
    fillSlot:   (id, team, pos, body)    => req('POST',   `/friendlies/${id}/players/${team}/${pos}`, body),
    clearSlot:  (id, team, pos)          => req('DELETE', `/friendlies/${id}/players/${team}/${pos}`),
    propose:    (id, sets)               => req('POST',   `/friendlies/${id}/proposals`, { sets }),
    accept:     (id, proposalId)         => req('POST',   `/friendlies/${id}/proposals/${proposalId}/accept`),
    invite:     (id, team, pos)          => req('POST',   `/friendlies/${id}/players/${team}/${pos}/invite`),
    inviteInfo: (token)                  => req('GET',    `/friendlies/invites/${encodeURIComponent(token)}`),
    claim:      (token)                  => req('POST',   `/friendlies/invites/${encodeURIComponent(token)}/accept`),
  },
  photos: {
    list:          (tournamentId)                       => req('GET',    `/tournaments/${tournamentId}/photos`),
    upload:        (tournamentId, file, caption)        => reqMultipart('POST', `/tournaments/${tournamentId}/photos`, imageForm(file, { caption })),
    updateCaption: (tournamentId, photoId, caption)     => req('PATCH',  `/tournaments/${tournamentId}/photos/${photoId}`, { caption }),
    setCover:      (tournamentId, photoId)              => req('PATCH',  `/tournaments/${tournamentId}/photos/${photoId}/cover`),
    delete:        (tournamentId, photoId)              => req('DELETE', `/tournaments/${tournamentId}/photos/${photoId}`),
    // Posts de Instagram embebidos en la galería
    instagram:       (tournamentId)                     => req('GET',    `/tournaments/${tournamentId}/photos/instagram`),
    addInstagram:    (tournamentId, url)                => req('POST',   `/tournaments/${tournamentId}/photos/instagram`, { url }),
    deleteInstagram: (tournamentId, postId)             => req('DELETE', `/tournaments/${tournamentId}/photos/instagram/${postId}`),
  },
}