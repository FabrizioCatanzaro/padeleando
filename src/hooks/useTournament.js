import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import { adaptTournament, adaptMatch, adaptScheduled, patchBracketNames, getTournamentWinnerLabel, courtIdDe, canchaPorDefecto, localDateStr } from '../utils/helpers';
import { fusionarVivos } from '../utils/live';
import { esReintentable } from '../utils/liveQueue';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

export function useTournament(groupId, tournamentId) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tournament, setTournament] = useState(null);
  const [canManage,         setCanManage]         = useState(false);
  const [groupOwnerIsPremium, setGroupOwnerIsPremium] = useState(false);
  const [groupName,  setGroupName]  = useState(null);
  const [groupEmojis, setGroupEmojis] = useState([]);
  // groupId puede venir de la URL o resolverse desde el torneo cargado.
  const [groupIdResolved, setGroupIdResolved] = useState(groupId ?? null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [notFound,   setNotFound]   = useState(false);
  const [saved,      setSaved]      = useState(false);

  // Carga el torneo al montar (o cuando cambia tournamentId).
  // `silent` refresca los datos sin activar el skeleton de carga: se usa tras
  // agregar/editar jugadores o parejas para evitar el parpadeo de recarga.
  const reload = useCallback(async (silent = false) => {
    if (!tournamentId) {
      if (groupId) {
        setGroupIdResolved(groupId);
        try {
          const g = await api.groups.meta(groupId);
          setGroupOwnerIsPremium(g.owner_is_premium ?? false);
        } catch { /* ignorar */ }
      }
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const t = await api.tournaments.get(tournamentId);
      setTournament((prev) => {
        const nuevo = adaptTournament(t);
        if (prev?.id !== nuevo.id || !Array.isArray(nuevo.live_match)) return nuevo;
        return { ...nuevo, live_match: fusionarVivos(prev.live_match, nuevo.live_match) };
      });
      setCanManage(t.can_manage ?? false);
      setGroupOwnerIsPremium(t.owner_is_premium ?? false);
      setGroupIdResolved(groupId ?? t.group_id ?? null);
    } catch (e) {
      setError(e.message);
      setNotFound(e.status === 404);
    } finally {
      setLoading(false);
    }
  }, [tournamentId, groupId]);

  useEffect(() => { reload(); }, [reload]);

  // El nombre y los emojis de la categoría no cambian mientras se juega, así
  // que se piden una vez y no en cada reload(). Antes iban encadenados dentro
  // de reload() —una segunda petición en serie— y se repetían tras cada
  // partido, jugador o pareja que se cargaba.
  useEffect(() => {
    if (!groupIdResolved) return;
    let cancelled = false;
    api.groups.meta(groupIdResolved)
      .then((g) => {
        if (cancelled) return;
        setGroupName(g.name);
        setGroupEmojis(g.emojis ?? []);
      })
      .catch(() => { /* el encabezado se muestra sin nombre de categoría */ });
    return () => { cancelled = true; };
  }, [groupIdResolved]);
 
  function flash() { setSaved(true); setTimeout(() => setSaved(false), 1500); }
 
  // ── Crear torneo ────────────────────────────────────────────────────
  async function handleCreate(name, playerNames, pairsInput, format = 'liga', numberOfCourts = 1, extra = {}) {

    const t = await api.tournaments.create({
      groupId,
      name,
      mode:             pairsInput ? 'pairs' : 'free',
      format,
      playerNames:      playerNames.filter(Boolean),
      pairs:            pairsInput ?? [],
      number_of_courts: numberOfCourts ?? 1,
      club_id:          extra.club_id ?? null,
      event_date:       extra.event_date ?? null,
      event_time:       extra.event_time ?? null,
      pending_club_request_id: extra.pending_club_request_id ?? null,
      signup_open:       extra.signup_open ?? null,
      signup_price:      extra.signup_price ?? null,
      signup_price_unit: extra.signup_price_unit ?? null,
      signup_contacts:   extra.signup_contacts?.length ? extra.signup_contacts : null,
      level:             extra.level ?? null,
      signup_capacity:      extra.signup_capacity ?? null,
      signup_capacity_unit: extra.signup_capacity_unit ?? null,
      signup_closes_at:     extra.signup_closes_at ?? null,
      rules:                extra.rules ?? null,
      signup_online:        extra.signup_online ?? false,
      signup_fee_payer:     extra.signup_fee_payer ?? 'player',
      signup_payment_note:  extra.signup_payment_note ?? null,
      signup_deposit_type:       extra.signup_deposit_type ?? null,
      signup_deposit_value:      extra.signup_deposit_value ?? null,
      signup_deposit_refundable: extra.signup_deposit_refundable ?? true,
      signup_pay_later:          extra.signup_pay_later ?? false,
      ...(format === 'liga' && extra.liga ? extra.liga : {}),
      ...(format === 'copa' && extra.copa ? extra.copa : {}),
    });
    setTournament(adaptTournament(t));
    return t.id; // para que App.js pueda navegar al torneo
  }
 
  // ── Partidos ────────────────────────────────────────────────────────
  // Cargar y corregir resultados es la acción más repetida del producto: se
  // hace decenas de veces durante un torneo. Los tres endpoints devuelven la
  // fila afectada (RETURNING *), así que se aplica esa respuesta al estado
  // local en vez de volver a pedir el torneo entero. La tabla de posiciones se
  // deriva de `matches` en el cliente, de modo que se actualiza sola.
  const sinLive = ({ live_match: _omit, ...row }) => row; // eslint-disable-line no-unused-vars
  async function handleAddMatch(matchData) {
    const court = canchaPorDefecto(tournament, matchData.court ?? null);
    const created = await api.matches.create({
      tournamentId: tournament.id,
      team1:        matchData.team1,
      team2:        matchData.team2,
      score1:       matchData.score1,
      score2:       matchData.score2,
      playedAt:     matchData.date,
      duration_seconds: matchData.duration_seconds,
      sets_format:  matchData.sets_format ?? null,
      sets:         matchData.sets ?? [],
      court,
      court_id:     courtIdDe(tournament, court),
      // Si venía programado, el backend lo saca del fixture en la misma
      // llamada: en dos viajes, un fallo entre medio lo dejaría duplicado.
      scheduledId:  matchData.scheduledId ?? null,
      liveId:       matchData.liveId ?? null,
    });
    // El backend ordena por created_at DESC: el nuevo va al principio.
    setTournament((prev) => (prev ? {
      ...prev,
      matches: [adaptMatch(sinLive(created)), ...prev.matches],
      scheduled_matches: matchData.scheduledId
        ? (prev.scheduled_matches ?? []).filter((s) => s.id !== matchData.scheduledId)
        : (prev.scheduled_matches ?? []),
      ...(matchData.liveId ? { live_match: created.live_match?.length ? created.live_match : null } : {}),
    } : prev));
    flash();
    showToast('Partido registrado');
  }

  // ── Fixture ───────────────────────────────────────────────────────────────
  async function handleAddScheduled(data) {
    const court = canchaPorDefecto(tournament, data.court ?? null);
    const created = await api.scheduled.create({
      tournamentId: tournament.id,
      team1: data.team1,
      team2: data.team2,
      court,
      court_id: courtIdDe(tournament, court),
      scheduled_at: data.scheduled_at ?? null,
      ...(data.round != null ? { round: data.round } : {}),
      ...(data.scheduled_date !== undefined ? { scheduled_date: data.scheduled_date } : {}),
    });
    setTournament((prev) => (prev ? {
      ...prev,
      scheduled_matches: [...(prev.scheduled_matches ?? []), adaptScheduled(created)],
    } : prev));
    showToast('Partido programado');
    return adaptScheduled(created);
  }

  async function handleEditScheduled(id, data) {
    const body = 'court' in data ? { ...data, court_id: courtIdDe(tournament, data.court) } : data;
    const updated = await api.scheduled.update(id, body);
    setTournament((prev) => (prev ? {
      ...prev,
      scheduled_matches: (prev.scheduled_matches ?? []).map(
        (s) => (s.id === id ? adaptScheduled(updated) : s),
      ),
    } : prev));
  }

  // ── Liga por fechas ──────────────────────────────────────────────────────
  async function handlePreviewFecha(body) {
    return api.tournaments.fechas.create(tournament.id, { ...body, preview: true });
  }

  async function handleSaveFecha(number, body) {
    const res = number == null
      ? await api.tournaments.fechas.create(tournament.id, body)
      : await api.tournaments.fechas.update(tournament.id, number, body);
    await reload(true);
    showToast(number == null ? `Fecha ${res.fecha.number} armada` : `Fecha ${number} actualizada`);
    return res;
  }

  async function handleDeleteFecha(number) {
    await api.tournaments.fechas.delete(tournament.id, number);
    await reload(true);
    showToast(`Fecha ${number} deshecha`, 'info');
  }

  async function handleDeleteScheduled(id) {
    await api.scheduled.delete(id);
    setTournament((prev) => (prev ? {
      ...prev,
      scheduled_matches: (prev.scheduled_matches ?? []).filter((s) => s.id !== id),
    } : prev));
    showToast('Sacado del fixture');
  }

  async function handleEditMatch(matchId, matchData) {
    const updated = await api.matches.update(matchId, {
      team1:            matchData.team1,
      team2:            matchData.team2,
      score1:           matchData.score1,
      score2:           matchData.score2,
      playedAt:         matchData.date,
      duration_seconds: matchData.duration_seconds ?? null,
      sets_format:      matchData.sets_format ?? null,
      sets:             matchData.sets ?? [],
      court:            matchData.court ?? null,
      court_id:         courtIdDe(tournament, matchData.court),
    });
    setTournament((prev) =>
      prev
        ? { ...prev, matches: prev.matches.map((m) => (m.id === matchId ? adaptMatch(updated) : m)) }
        : prev
    );
    flash();
    showToast('Partido actualizado');
  }

  async function handleDeleteMatch(matchId) {
    await api.matches.delete(matchId);
    setTournament((prev) =>
      prev ? { ...prev, matches: prev.matches.filter((m) => m.id !== matchId) } : prev
    );
    showToast('Partido eliminado', 'error');
  }
 
  // ── Jugadores ───────────────────────────────────────────────────────
  async function syncMode() {
    const t = await api.tournaments.get(tournamentId);
    // Americano, copa y liga en varios días se juegan siempre con parejas fijas.
    if (t.format === 'americano' || t.format === 'copa' || t.liga_mode === 'temporada') return;
    const count = (t.players ?? []).filter((p) => !p.removed).length;
    // Solo forzar 'free' si el count es impar (no se pueden tener parejas fijas con impar)
    if (count % 2 !== 0 && t.mode === 'pairs') {
      await api.tournaments.update(t.id, { mode: 'free' });
    }
  }

  async function handleUpdateMode(newMode) {
    await api.tournaments.update(tournament.id, { mode: newMode });
    await reload(true);
    flash();
    showToast(newMode === 'pairs' ? 'Modo: parejas fijas' : 'Modo: equipos libres', 'info');
  }

  async function handleAddPlayer(name) {
    await api.players.resolve(name, groupId, tournamentId);
    try { await syncMode(); } catch { /* el jugador ya se agregó: igual se refresca */ }
    await reload(true);
    flash();
    showToast('Jugador agregado');
  }

  async function handleEditPlayer(playerId, newName) {
    await api.players.rename(playerId, newName, groupId);
    await reload(true);
    flash();
    showToast('Jugador actualizado');
  }

  async function handleDeletePlayer(playerId) {
    try {
      await api.players.removeFromTournament(playerId, tournamentId);
    } catch (err) {
      // 409 si está en una pareja activa: primero se retira o elimina la pareja.
      showToast(err.message, 'error');
      return;
    }
    try { await syncMode(); } catch { /* el jugador ya se eliminó: igual se refresca */ }
    await reload(true);
    showToast('Jugador eliminado', 'error');
  }

  // ── Parejas ─────────────────────────────────────────────────────────
  async function handleAddPair(p1Id, p2Id) {
    await api.pairs.create({ tournamentId: tournament.id, p1Id, p2Id });
    if (tournament.mode === 'free') {
      await api.tournaments.update(tournament.id, { mode: 'pairs' });
    }
    await reload(true);
    flash();
    showToast('Pareja creada');
  }

  async function handleEditPair(pairId, p1Id, p2Id) {
    try {
      await api.pairs.update(pairId, { p1Id, p2Id });
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
    await reload(true);
    flash();
    showToast('Pareja actualizada');
  }

  async function handleDeletePair(pairId) {
    try {
      await api.pairs.delete(pairId);
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
    await reload(true);
    showToast('Pareja eliminada', 'error');
  }

  // Baja con el torneo en juego: sus programados pasan a W.O. 6-0 y, si hay
  // cuadro, sus cruces se resuelven solos. Se recarga entero porque cambian
  // parejas, partidos, programados y cuadro a la vez.
  async function handleWithdrawPair(pairId) {
    try {
      const res = await api.pairs.withdraw(pairId);
      await reload(true);
      showToast(res.walkovers > 0
        ? `Pareja retirada: ${res.walkovers} ${res.walkovers === 1 ? 'partido' : 'partidos'} por W.O.`
        : res.cancelled > 0
          ? `Pareja dada de baja: ${res.cancelled} ${res.cancelled === 1 ? 'partido cancelado' : 'partidos cancelados'}`
          : 'Pareja retirada', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Scores y torneo ─────────────────────────────────────────────────
  async function handleResetScores() {
    await api.tournaments.resetScores(tournament.id);
    await reload();
    showToast('Puntos reiniciados', 'info');
  }

  async function handleDeleteTournament() {
    await api.tournaments.delete(tournament.id);
    showToast('Torneo eliminado', 'error');
  }

  // PATCH devuelve la fila de tournaments, sin players/pairs/matches ni los
  // campos derivados de los JOIN (club_name, owner_is_premium…). Por eso se
  // fusionan sólo los campos escalares que la propia respuesta trae, en vez de
  // reemplazar el torneo entero.
  async function handleToggleStatus() {
    const newStatus = tournament.status === 'active' ? 'finished' : 'active';
    const body = { status: newStatus };
    // El ganador de una liga sólo se resuelve si el torneo está finalizado, y
    // acá el estado local todavía es el anterior: sin forzarlo, winner_label se
    // guardaba siempre vacío salvo en americano.
    if (newStatus === 'finished') {
      body.winner_label = getTournamentWinnerLabel({ ...tournament, status: 'finished' }) ?? '';
    }
    const updated = await api.tournaments.update(tournament.id, body);
    setTournament((prev) =>
      prev ? { ...prev, status: updated.status, winner_label: updated.winner_label } : prev
    );
    showToast(newStatus === 'finished' ? 'Torneo finalizado' : 'Torneo reanudado', 'info');
  }

  async function handleUpdateName(name) {
    const updated = await api.tournaments.update(tournament.id, { name });
    setTournament((prev) => (prev ? { ...prev, name: updated.name } : prev));
    showToast('Nombre actualizado');
  }

  // Acá sí hace falta recargar: club_name y club_courts salen de un JOIN con
  // clubs que el PATCH no devuelve.
  async function handleUpdateClubEvent({ club_id, pending_club_request_id, event_date, event_time, number_of_courts }) {
    await api.tournaments.update(tournament.id, { club_id, pending_club_request_id, event_date, event_time, number_of_courts });
    await reload(true);
    showToast('Club y fecha actualizados');
  }

  // "Datos del torneo" con un solo botón: club, fecha e inscripción en una
  // sola llamada, sólo con lo que cambió (auditoría UI).
  async function handleUpdateDatos({ club = null, signup = null, rules }) {
    const body = {};
    if (club) {
      Object.assign(body, {
        club_id: club.club_id, pending_club_request_id: club.pending_club_request_id,
        event_date: club.event_date, event_time: club.event_time,
      });
      if (club.number_of_courts !== undefined) body.number_of_courts = club.number_of_courts;
    }
    if (signup) {
      Object.assign(body, {
        signup_open:          signup.open,
        signup_price:         signup.price,
        signup_price_unit:    signup.unit,
        signup_contacts:      (signup.contacts ?? []).filter((c) => c.value.trim()),
        level:                signup.level ?? null,
        signup_capacity:      signup.capacity ?? null,
        signup_capacity_unit: signup.capacity_unit ?? null,
        signup_closes_at:     signup.closes_at ?? null,
        ...('online' in signup ? {
          signup_online: signup.open && signup.online === true,
          signup_fee_payer: signup.fee_payer ?? 'player',
          signup_payment_note: signup.payment_note?.trim() || null,
          signup_deposit_type:       signup.deposit_type ?? null,
          signup_deposit_value:      signup.deposit_type ? signup.deposit_value : null,
          signup_deposit_refundable: signup.deposit_refundable !== false,
          signup_pay_later:            signup.pay_later === true,
        } : {}),
        ...('rules' in signup ? { rules: signup.rules ?? null } : {}),
      });
    }
    if (rules !== undefined) body.rules = rules;
    if (Object.keys(body).length === 0) return;
    await api.tournaments.update(tournament.id, body);
    await reload(true);
    showToast('Datos del torneo guardados');
  }

  // Los errores los muestra la tarjeta del flyer.
  async function handleUploadFlyer(file) {
    const { flyer_url } = await api.tournaments.uploadFlyer(tournament.id, file);
    setTournament((prev) => (prev ? { ...prev, flyer_url } : prev));
    showToast('Flyer guardado');
  }

  async function handleDeleteFlyer() {
    await api.tournaments.deleteFlyer(tournament.id);
    setTournament((prev) => (prev ? { ...prev, flyer_url: null } : prev));
    showToast('Flyer quitado');
  }

  async function handleUpdateLiga(body) {
    try {
      await api.tournaments.update(tournament.id, body);
      await reload(true);
      showToast('Opciones de la liga guardadas');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Copa: grupos, premios y datos de los jugadores ─────────────────────
  async function handleSorteoGrupos(cabezas) {
    return api.tournaments.zonas.sorteo(tournament.id, cabezas);
  }

  async function handleSaveGrupos(assignment, cabezas) {
    await api.tournaments.zonas.save(tournament.id, assignment, cabezas);
    await reload(true);
    showToast('Grupos guardados');
  }

  async function handleUndoGrupos() {
    try {
      await api.tournaments.zonas.undo(tournament.id);
      await reload(true);
      showToast('Grupos deshechos', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUpdateCopa(body) {
    await api.tournaments.update(tournament.id, body);
    await reload(true);
    showToast('Opciones de la copa guardadas');
  }

  async function handleSavePrizes(prizes) {
    const { prizes: saved } = await api.tournaments.prizes.save(tournament.id, prizes);
    setTournament((prev) => (prev ? { ...prev, prizes: saved } : prev));
    showToast('Premios guardados');
  }

  async function handlePrizeWinner(prizeId, body) {
    const saved = await api.tournaments.prizes.winner(tournament.id, prizeId, body);
    setTournament((prev) => (prev ? {
      ...prev, prizes: (prev.prizes ?? []).map((p) => (p.id === prizeId ? saved : p)),
    } : prev));
  }

  async function handleUpdatePlayerDatos(playerId, body) {
    await api.players.datos(playerId, tournament.id, body);
    await reload(true);
    showToast('Datos del jugador guardados');
  }

  async function handleUpdateSignup({ open, price, unit, contacts, level, capacity, capacity_unit, closes_at, rules }) {
    const updated = await api.tournaments.update(tournament.id, {
      signup_open:       open,
      signup_price:      price,
      signup_price_unit: unit,
      signup_contacts:   (contacts ?? []).filter((c) => c.value.trim()),
      level:             level ?? null,
      signup_capacity:      capacity ?? null,
      signup_capacity_unit: capacity_unit ?? null,
      signup_closes_at:     closes_at ?? null,
      ...(rules !== undefined ? { rules } : {}),
    });
    setTournament((prev) => (prev ? { ...prev, ...updated } : prev));
    showToast('Inscripción actualizada');
  }

  // ── En vivo ─────────────────────────────────────────────────────────
  // El servidor es la fuente: cada respuesta trae la lista entera y reemplaza la local.
  const setLive = (list) => setTournament((prev) => (prev ? { ...prev, live_match: list?.length ? fusionarVivos(prev.live_match, list) : null } : prev));

  async function handleLiveStart(body) {
    try {
      const court = canchaPorDefecto(tournament, body.court ?? null);
      const res = await api.tournaments.liveStart(tournament.id, { ...body, court, courtId: body.courtId ?? courtIdDe(tournament, court) ?? null });
      setLive(res.live_match);
      return res.entry;
    } catch (err) {
      showToast(err.message, 'error');
      return null;
    }
  }

  // Recibe el lote de useLiveQueue: la tarjeta ya muestra los toques y acá solo llega lo confirmado.
  async function handleLiveOps(entryId, ops) {
    try {
      const res = await api.tournaments.liveOps(tournament.id, entryId, ops);
      setLive(res.live_match);
      return { entry: res.entry };
    } catch (err) {
      if (esReintentable(err)) return { reintentar: true };
      showToast(err.message, 'error');
      reload(true);
      return { error: true };
    }
  }

  async function handleLiveCancel(entryId) {
    try {
      const res = await api.tournaments.liveCancel(tournament.id, entryId);
      setLive(res.live_match);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Terminar: guarda el resultado con liveId y el servidor saca la entrada en la misma llamada.
  async function handleLiveFinish(entry, result) {
    try {
      if (entry.source === 'bracket') {
        await handleUpdateBracketMatch(entry.bracketMatchId, result.score1, result.score2, null, result.court, false,
          { sets_format: result.sets_format, sets: result.sets, liveId: entry.id }, entry.cup ?? 'oro');
      } else {
        await handleAddMatch({
          team1: entry.team1Ids, team2: entry.team2Ids,
          score1: result.score1, score2: result.score2,
          date: localDateStr(), duration_seconds: null,
          sets_format: result.sets_format, sets: result.sets,
          court: result.court, scheduledId: entry.scheduledId ?? null, liveId: entry.id,
        });
      }
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  }

  // El back guarda el calendario como partidos programados y devuelve el
  // fixture completo: se reemplaza en el estado local sin recargar el torneo.
  async function handleGenerateSchedule() {
    try {
      const data = await api.tournaments.schedule(tournament.id);
      // El calendario sugerido vivía acá antes de guardarse en la base.
      try { localStorage.removeItem(`previa_schedule_${tournament.id}`); } catch { /* sin storage */ }
      setTournament((prev) =>
        prev ? { ...prev, scheduled_matches: data.scheduled_matches.map(adaptScheduled) } : prev
      );
      showToast(data.created > 0
        ? `${data.created} ${data.created === 1 ? 'partido programado' : 'partidos programados'}`
        : 'No quedan partidos por programar', 'info');
      return data.schedule;
    } catch (err) {
      showToast(err.message, 'error');
      return null;
    }
  }

  async function handleGenerateBracket() {
    try {
      const res = await api.tournaments.bracket(tournament.id);
      applyBracket(res.bracket);
      showToast('Cuadro generado');
    } catch (err) {
      showToast(err.message, 'error');
      // Otro organizador ya lo generó: se trae el torneo para mostrar ese cuadro.
      if (err.data?.code === 'bracket_exists') reload(true);
    }
  }

  async function handleGeneratePlayoffs() {
    try {
      const res = await api.tournaments.playoffs(tournament.id);
      applyBracket(res.bracket);
      showToast('Playoffs armados');
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      if (err.data?.code === 'bracket_exists') reload(true);
      return false;
    }
  }

  // Los tres endpoints del cuadro devuelven el bracket ya actualizado: se aplica al
  // estado local como con los partidos de la previa, sin volver a pedir el torneo
  // (eso disparaba el skeleton y hacía "parpadear" toda la página tras cada carga).
  // `cup` elige el cuadro: el principal o, en la copa, el de plata.
  const colCuadro = (cup) => (cup === 'plata' ? 'bracket_plata' : 'bracket');
  function applyBracket(bracket, cup) {
    setTournament((prev) =>
      prev ? { ...prev, [colCuadro(cup)]: patchBracketNames(bracket, prev.pairs, prev.players) } : prev
    );
  }

  async function handleUpdateBracketMatch(matchId, score1, score2, duration_seconds, court, isEdit = false, setsData = {}, cup) {
    const res = await api.tournaments.updateBracket(tournament.id, matchId, {
      score1, score2, duration_seconds, court: isEdit ? court : canchaPorDefecto(tournament, court ?? null),
      sets_format: setsData.sets_format ?? null,
      sets:        setsData.sets ?? [],
      ...(setsData.liveId ? { liveId: setsData.liveId } : {}),
    }, cup);
    applyBracket(res[colCuadro(cup)], cup);
    if (setsData.liveId) setLive(res.live_match);
    flash();
    showToast(isEdit ? 'Partido actualizado' : 'Partido registrado');
  }

  async function handleClearBracketMatch(matchId, cup) {
    const res = await api.tournaments.clearBracketMatch(tournament.id, matchId, cup);
    applyBracket(res[colCuadro(cup)], cup);
    flash();
    showToast('Resultado borrado');
  }

  async function handleSetBracket(bracket, cup) {
    const res = await api.tournaments.setBracket(tournament.id, bracket, cup);
    applyBracket(res[colCuadro(cup)], cup);
    flash();
    showToast('Cruces actualizados');
  }

  async function handleDeleteBracket() {
    await api.tournaments.deleteBracket(tournament.id);
    localStorage.removeItem(`bracket_live_${tournament.id}`);
    localStorage.removeItem(`bracket_live_${tournament.id}:plata`);
    setTournament((prev) => (prev ? { ...prev, bracket: null, bracket_plata: null, live_match: null } : prev));
    showToast('Cuadro borrado');
  }

  async function handleProgramarCruce(matchId, body, cup) {
    try {
      const res = await api.tournaments.programarCruce(tournament.id, matchId, body, cup);
      applyBracket(res[colCuadro(cup)], cup);
      showToast('Partido programado');
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  }

  // Copa: propuesta de cruces (no guarda nada) y armado de los cuadros.
  // Sin toast: ArmarCuadro muestra el motivo en la solapa, y se pide cada vez que se abre.
  async function handlePropuestaCopa() {
    try {
      return await api.tournaments.copaCuadro.propuesta(tournament.id);
    } catch (err) {
      if (err.data?.code === 'bracket_exists') reload(true);
      return { error: err.message };
    }
  }

  async function handleArmarCopa(oro, plata) {
    try {
      const res = await api.tournaments.copaCuadro.armar(tournament.id, oro, plata);
      setTournament((prev) => (prev ? {
        ...prev,
        bracket: patchBracketNames(res.bracket, prev.pairs, prev.players),
        bracket_plata: patchBracketNames(res.bracket_plata, prev.pairs, prev.players),
      } : prev));
      showToast(tournament.copa_config?.mode === 'cuadro' ? 'Cuadro armado' : 'Playoffs armados');
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      if (err.data?.code === 'bracket_exists') reload(true);
      return false;
    }
  }

  function getShareLink() {
    if (!tournament) return '';
    return `${window.location.origin}/view/${tournament.id}`;
  }
 
  // Gate general de gestión: dueño de la categoría O co-organizador (backend can_manage).
  const isOwner = !!user && !!tournament && canManage;

  return {
    tournament, groupName, groupEmojis, groupOwnerIsPremium, loading, error, notFound, saved, isOwner,
    handleCreate,
    handleAddMatch,    handleEditMatch,    handleDeleteMatch,
    handleAddScheduled, handleEditScheduled, handleDeleteScheduled,
    handlePreviewFecha, handleSaveFecha, handleDeleteFecha,
    handleAddPlayer,   handleEditPlayer,   handleDeletePlayer,
    handleAddPair,     handleEditPair,     handleDeletePair,     handleWithdrawPair,
    handleResetScores, handleDeleteTournament,
    getShareLink, handleToggleStatus, handleUpdateName, handleUpdateClubEvent, handleUpdateSignup, handleUpdateDatos,
    handleLiveStart, handleLiveOps, handleLiveCancel, handleLiveFinish,
    handleGenerateSchedule, handleGenerateBracket, handleUpdateBracketMatch, handleClearBracketMatch, handleSetBracket, handleDeleteBracket,
    handleUpdateMode, handleUpdateLiga, handleGeneratePlayoffs, handleUploadFlyer, handleDeleteFlyer,
    handleProgramarCruce, handlePropuestaCopa, handleArmarCopa,
    handleSorteoGrupos, handleSaveGrupos, handleUndoGrupos, handleUpdateCopa, handleSavePrizes, handlePrizeWinner, handleUpdatePlayerDatos,
    refresh: () => reload(true),
  };
}
