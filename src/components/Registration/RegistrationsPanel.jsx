import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Settings, FileCheck, Clock, IdCard, CreditCard, MessageCircle, Share2 } from 'lucide-react';
import { resumenDisponibilidad } from '../../utils/disponibilidad';
import { whatsappHref } from '../../utils/copa';
import { api } from '../../utils/api';
import { refreshSummary } from '../../hooks/useSummary';
import { levelLabel } from '../../utils/category';
import PlayerAvatar from '../shared/PlayerAvatar';
import Btn from '../shared/Btn';
import PlayerSheet from '../shared/PlayerSheet';
import Switch from '../shared/Switch';
import MercadoPagoLogo from '../shared/MercadoPagoLogo';
import { fmtCierre, cupoTexto, ESTADO_META, montoClub, pesos } from './format';

// Estado del cobro por la app de una inscripción.
function PagoLinea({ r }) {
  const meta = {
    approved:      { texto: r.status === 'cancelled' && Number(r.balance_amount) > 0 ? `Te queda la seña: ${pesos(r.total_amount)}`
      : `${Number(r.balance_amount) > 0 ? 'Señó' : 'Pagó'} ${pesos(r.total_amount)} por la app`, cls: 'text-green' },
    refunded:      { texto: `Se le devolvieron ${pesos(r.total_amount)}`, cls: 'text-secondary' },
    refund_failed: { texto: 'El reintegro falló: devolvé el pago desde tu Mercado Pago', cls: 'text-danger' },
  }[r.payment_status];
  if (!meta) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] ${meta.cls}`} title={r.refund_error ?? undefined}>
      <CreditCard size={13} aria-hidden="true" /> {meta.texto}
    </span>
  );
}

const FILTROS = [
  { id: 'pending',  label: 'Por aprobar' },
  { id: 'unpaired', label: 'Sin pareja' },
  { id: 'approved', label: 'Aprobadas' },
  { id: 'waitlist', label: 'En espera' },
  { id: 'closed',   label: 'Descartadas' },
];

const MOTIVOS = ['Excedido de nivel', 'Cupo completo', 'Falta la seña'];

function hace(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 60) return `hace ${Math.max(1, min)} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}

function Jugador({ name, username, avatar, category, stats, guestPhone, onFicha }) {
  const pct = stats?.pj > 0 ? Math.round((stats.pg / stats.pj) * 100) : null;
  return (
    <div className="flex items-center gap-3 min-w-0">
      <PlayerAvatar name={name} src={avatar} size={44} />
      <div className="min-w-0">
        <div className="text-[15px] leading-snug text-white font-bold truncate">{name}</div>
        <div className="text-[13px] text-secondary truncate">
          {guestPhone ? `Sin cuenta, ${guestPhone}` : `${category ?? 'Sin categoría'}, ${stats?.pj ? `${stats.pj} PJ, ${pct} % ganados` : 'sin partidos en la app'}`}
        </div>
        {username && <div className="text-[12.5px] text-muted truncate">@{username}</div>}
      </div>
      {onFicha && (
        <button type="button" onClick={onFicha} aria-label={`Ver ficha de ${name}`} title="Ver ficha"
          className="shrink-0 w-10 h-10 ml-auto @xl:ml-1 rounded-lg border border-border-strong bg-transparent text-secondary hover:text-white hover:border-soft flex items-center justify-center cursor-pointer transition-colors">
          <IdCard size={16} />
        </button>
      )}
    </div>
  );
}

function Celda({ label, valor, children }) {
  return (
    <div className="px-4 py-3.5 bg-surface flex flex-col gap-1 min-w-0">
      <dt className="font-sans text-[12.5px] text-secondary">{label}</dt>
      <dd className="m-0 font-sans font-bold text-[18px] leading-tight text-white tabular-nums">{valor}</dd>
      {children && <dd className="m-0 font-sans text-[12.5px] text-secondary leading-snug">{children}</dd>}
    </div>
  );
}

const ACCION = 'text-left bg-transparent border-0 p-0 text-[13px] font-semibold text-brand font-sans cursor-pointer hover:underline';

// Pestaña INSCRIPCIONES del organizador: aprobar, rechazar, lista de espera,
// armar parejas con los que se anotaron solos y marcar pagos.
export default function RegistrationsPanel({ tournament, onTournamentChanged, onAddPair, onConfigure, onCobros, onPendingCount, onShare }) {
  const [ficha, setFicha] = useState(null);
  const [data, setData]       = useState(null);
  const [error, setError]     = useState(null);
  const [elegido, setElegido] = useState(null);       // filtro tocado; sin tocar, el primero con algo para ver
  const [busy, setBusy]       = useState(null);
  const [rechazo, setRechazo] = useState(null);       // inscripción a rechazar
  const [motivo, setMotivo]   = useState('');
  const [elegidos, setElegidos] = useState([]);       // ids de jugadores para armar pareja
  const [aviso, setAviso]     = useState(null);

  const load = useCallback(() => {
    api.registrations.list(tournament.id)
      .then((d) => { setData(d); setError(null); onPendingCount?.(d.summary.pending); })
      .catch((e) => setError(e.message));
  }, [tournament.id, onPendingCount]);

  useEffect(() => { load(); }, [load]);

  const regs = useMemo(() => data?.registrations ?? [], [data]);
  const grupos = useMemo(() => ({
    pending:  regs.filter((r) => r.status === 'pending'),
    unpaired: regs.filter((r) => r.solo_unpaired),
    approved: regs.filter((r) => r.status === 'approved'),
    waitlist: regs.filter((r) => r.status === 'waitlist'),
    closed:   regs.filter((r) => r.status === 'rejected' || r.status === 'cancelled'),
  }), [regs]);

  async function decidir(r, action, reason) {
    setBusy(r.id);
    try {
      const updated = await api.registrations.decide(r.id, action, reason);
      load();
      refreshSummary();
      if (updated.status === 'approved') onTournamentChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function marcarPago(r, paid) {
    setData((d) => ({ ...d, registrations: d.registrations.map((x) => (x.id === r.id ? { ...x, paid } : x)) }));
    try { await api.registrations.paid(r.id, paid); load(); }
    catch (e) { setError(e.message); load(); }
  }

  async function reintegrarTodo() {
    if (!window.confirm('Se cierra la inscripción, se cancelan todas las inscripciones activas y se devuelve todo lo cobrado por la app desde tu Mercado Pago. Necesitás saldo en la cuenta. ¿Seguimos?')) return;
    setBusy('todo');
    try {
      const r = await api.registrations.refundAll(tournament.id);
      setAviso(`${r.cancelled} inscripciones canceladas · ${r.refunded} reintegradas${r.failed ? ` · ${r.failed} sin reintegrar: revisá el saldo de tu Mercado Pago` : ''}.`);
      load();
      onTournamentChanged?.();
    } catch (e) { setError(e.message); }
    finally { setBusy(null); }
  }

  async function armarPareja() {
    if (elegidos.length !== 2) return;
    setBusy('pareja');
    try {
      await onAddPair?.(elegidos[0], elegidos[1]);
      setElegidos([]);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  if (error && !data) return <p className="text-danger text-[13px]">{error}</p>;
  if (!data) return <div style={{ minHeight: 300 }} />;

  const { summary, signup } = data;
  const cupo = cupoTexto(signup);
  const cierre = fmtCierre(signup.closes_at);
  const filtro = elegido ?? (grupos.pending.length ? 'pending' : grupos.waitlist.some((r) => r.pay_at_club) ? 'waitlist' : grupos.approved.length ? 'approved' : 'pending');
  const lista = grupos[filtro];
  const online = tournament.owner_mp_connected && tournament.signup_online;
  const cobradas = regs.filter((r) => r.payment_status === 'approved');
  // Lo que todavía se tiene que pagar por fuera: saldos de señas y precios enteros en el club.
  const faltaClub = regs.filter((r) => !r.paid && ['pending', 'approved', 'waitlist'].includes(r.status))
    .reduce((a, r) => a + (montoClub(r) ?? 0), 0);

  const fila = (r) => {
    const issues = r.level_check?.issues ?? [];
    const decide = r.status === 'pending' || r.status === 'waitlist';
    const enClub = montoClub(r);
    const horarios = [
      { nombre: r.p1_name, disp: r.availability, wa: r.p1_whatsapp, visible: r.p1_whatsapp_visible },
      ...(r.kind === 'pair' ? [{ nombre: r.p2_user_name ?? r.p2_name, disp: r.p2_availability, wa: r.p2_user_id ? r.p2_phone : null, visible: r.p2_whatsapp_visible }] : []),
    ].filter((j) => j.disp || j.wa);
    return (
      <li key={r.id} className="px-4 @xl:px-5 py-4 flex flex-col gap-4 @xl:flex-row @xl:items-center @xl:gap-6 border-t border-border first:border-t-0">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className={`grid gap-3 ${r.kind === 'pair' ? '@3xl:grid-cols-2' : ''}`}>
            <Jugador name={r.p1_name} username={r.p1_username} avatar={r.p1_avatar_url} category={r.p1_category} stats={r.p1_stats} onFicha={() => setFicha(r.p1_user_id)} />
            {r.kind === 'pair' && (
              r.p2_user_id
                ? <Jugador name={r.p2_user_name} username={r.p2_username} avatar={r.p2_avatar_url} category={r.p2_category} stats={r.p2_stats} onFicha={() => setFicha(r.p2_user_id)} />
                : <Jugador name={r.p2_name} guestPhone={r.p2_phone} />
            )}
          </div>
          {horarios.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {horarios.map((j) => (
                <div key={j.nombre} className="flex items-start gap-x-5 gap-y-1 flex-wrap text-[13px] text-content leading-snug">
                  <span className="inline-flex items-start gap-1.5 min-w-0">
                    <Clock size={14} className="shrink-0 mt-px text-soft" aria-hidden="true" />
                    <span>{r.kind === 'pair' && <span className="font-semibold text-white">{j.nombre}: </span>}{resumenDisponibilidad(j.disp) || 'Sin horarios'}{j.disp?.note && <span className="text-secondary"> “{j.disp.note}”</span>}</span>
                  </span>
                  {j.wa && (
                    <a href={whatsappHref(j.wa)} target="_blank" rel="noopener noreferrer" title={j.visible ? 'Lo ven los jugadores' : 'Solo lo ven los organizadores'}
                      className="inline-flex items-center gap-1.5 text-green no-underline hover:underline">
                      <MessageCircle size={14} className="shrink-0" aria-hidden="true" />{j.wa}
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
          {issues.length > 0 && (
            <p className="m-0 flex items-start gap-1.5 text-[13px] text-amber-300 leading-snug">
              <AlertTriangle size={14} className="shrink-0 mt-px" aria-hidden="true" />{issues.join('. ')}{signup.level ? ` (${levelLabel(signup.level)})` : ''}.
            </p>
          )}
          {r.status === 'rejected' && r.reject_reason && <p className="m-0 text-[13px] text-secondary">Motivo: “{r.reject_reason}”</p>}
          <div className="flex items-center gap-x-4 gap-y-1 flex-wrap text-[12.5px] text-secondary">
            <span>{r.kind === 'pair' ? 'Pareja' : r.solo_unpaired || decide ? 'Busca pareja' : 'Se anotó solo'}, {hace(r.created_at)}</span>
            {r.rules_accepted_at && <span className="inline-flex items-center gap-1.5"><FileCheck size={13} className="text-green" aria-hidden="true" /> Aceptó el reglamento</span>}
          </div>
        </div>

        <div className="@xl:w-58 shrink-0 flex flex-col gap-2.5 @xl:items-end">
          {(r.status === 'rejected' || r.status === 'cancelled') && (
            <span className={`self-start @xl:self-end text-[12px] font-bold px-2.5 py-0.5 rounded-full border ${ESTADO_META[r.status].color}`}>{ESTADO_META[r.status].label}</span>
          )}
          {r.payment_status && <PagoLinea r={r} />}
          {(enClub ? decide || r.status === 'approved' : r.status === 'approved' && !r.payment_status) && (
            <div className="flex items-center gap-2.5 text-[13px]">
              <span className={r.paid ? 'text-green font-semibold' : enClub ? 'text-amber-300' : 'text-secondary'}>
                {enClub ? `${r.paid ? 'Pagó' : 'Falta'} ${pesos(enClub)} en el club` : r.paid ? 'Pagó' : 'Falta el pago'}
              </span>
              <Switch checked={!!r.paid} onChange={(v) => marcarPago(r, v)} label={`Pago de ${r.p1_name}`} />
            </div>
          )}
          {decide && (
            <div className="w-full grid grid-cols-2 gap-2">
              <Btn onClick={() => { setRechazo(r); setMotivo(''); }} disabled={busy === r.id} className="min-h-11 !rounded-xl !px-2">Rechazar</Btn>
              <Btn variant="primary" onClick={() => decidir(r, 'approve')} loading={busy === r.id} className="min-h-11 !rounded-xl !px-2 !tracking-normal">
                {r.status === 'waitlist' ? 'Sumar' : 'Aprobar'}
              </Btn>
            </div>
          )}
        </div>
      </li>
    );
  };

  const VACIO = {
    pending:  signup.open ? 'No hay inscripciones por aprobar. Compartí el torneo para que se anoten.' : 'No hay inscripciones por aprobar.',
    unpaired: 'No hay jugadores aprobados sin pareja.',
    approved: 'Todavía no aprobaste inscripciones.',
    waitlist: 'No hay nadie en lista de espera.',
    closed:   'No hay inscripciones rechazadas ni canceladas.',
  };

  return (
    <>
      <section aria-labelledby="insc-titulo" className="@container flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex flex-col gap-1">
            <h2 id="insc-titulo" className="m-0 font-condensed font-bold text-[15px] text-white">{signup.open ? 'Inscripción abierta' : 'Inscripción cerrada'}</h2>
            <span className="text-[13px] text-secondary">{signup.open ? (cierre ? `Cierra el ${cierre}` : 'Sin fecha de cierre: la cerrás vos') : (signup.reason ?? 'Nadie puede anotarse')}</span>
          </div>
          <Btn icon={Settings} onClick={onConfigure} className="min-h-10 !rounded-xl !text-[13px]">Configurar</Btn>
        </div>

        <dl className="m-0 grid grid-cols-2 @xl:grid-cols-4 gap-px bg-border border border-border-mid rounded-2xl overflow-hidden">
          <Celda label="Por aprobar" valor={grupos.pending.length}>{grupos.waitlist.length > 0 ? `${grupos.waitlist.length} en espera` : null}</Celda>
          <Celda label="Cupo" valor={cupo ? `${cupo.used} de ${cupo.cap}` : 'Sin límite'}>
            {cupo ? (
              <>
                {signup.capacity_unit === 'player' ? 'jugadores' : 'parejas'}
                <span className="block h-1 mt-2 rounded-full bg-border-strong overflow-hidden" aria-hidden="true">
                  <span className="block h-full bg-brand" style={{ width: `${Math.min(100, (cupo.used / Math.max(1, cupo.cap)) * 100)}%` }} />
                </span>
              </>
            ) : `${grupos.approved.length} ${grupos.approved.length === 1 ? 'aprobada' : 'aprobadas'}`}
          </Celda>
          {online || cobradas.length > 0
            ? <Celda label="Cobrado" valor={pesos(cobradas.reduce((a, r) => a + Number(r.total_amount ?? 0), 0))}>{cobradas.length} {cobradas.length === 1 ? 'inscripción' : 'inscripciones'}{faltaClub > 0 && <span className="block">Faltan {pesos(faltaClub)} en el club</span>}</Celda>
            : <Celda label="Pagadas" valor={`${summary.paid} de ${grupos.approved.length}`}>Las marcás a mano</Celda>}
          <Celda label="Cobro" valor={online ? 'Por la app' : 'Por fuera'}>
            {online ? <MercadoPagoLogo alto={16} className="mt-0.5" />
              : tournament.is_owner && tournament.status !== 'finished'
                ? <button type="button" onClick={onCobros} className={ACCION}>{tournament.owner_mp_connected ? 'Activar en la app' : 'Vincular Mercado Pago'}</button>
                : 'Lo coordinan con el jugador'}
          </Celda>
        </dl>

        <div role="group" aria-label="Filtrar inscripciones" className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden @xl:flex-wrap">
          {FILTROS.map((f) => {
            const n = grupos[f.id].length;
            const on = filtro === f.id;
            return (
              <button key={f.id} type="button" aria-pressed={on} onClick={() => setElegido(f.id)}
                className={`shrink-0 h-10 px-4 rounded-full font-sans text-[13px] cursor-pointer transition-colors ${on ? 'bg-brand text-black font-bold border border-brand' : `bg-transparent border border-border-strong hover:text-white ${n ? 'text-content' : 'text-muted'}`}`}>
                {f.label} <span className={on ? '' : n ? 'font-bold text-white' : ''}>{n}</span>
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
        {aviso && <p role="status" className="m-0 text-[13px] text-soft">{aviso}</p>}

        {lista.length === 0 ? (
          <div className="min-h-32 px-5 py-6 rounded-2xl border border-dashed border-border-strong flex flex-col items-start justify-center gap-3">
            <p className="m-0 text-[14px] text-secondary leading-relaxed">{VACIO[filtro]}</p>
            {filtro === 'pending' && signup.open && onShare && <Btn icon={Share2} onClick={onShare} className="min-h-10 !rounded-xl !text-[13px]">Compartir el torneo</Btn>}
          </div>
        ) : filtro === 'unpaired' ? (
          <div className="rounded-2xl border border-border-mid bg-surface overflow-hidden">
            {lista.map((r) => {
              const on = elegidos.includes(r.p1_player_id);
              return (
                <label key={r.id} className={`flex items-center gap-4 px-4 @xl:px-5 py-3 border-b border-border cursor-pointer transition-colors ${on ? 'bg-brand/5' : 'hover:bg-surface-alt'}`}>
                  <input type="checkbox" checked={on} disabled={!on && elegidos.length >= 2}
                    onChange={() => setElegidos((e) => (on ? e.filter((x) => x !== r.p1_player_id) : [...e, r.p1_player_id]))}
                    className="shrink-0 w-5 h-5 accent-brand cursor-pointer" />
                  <Jugador name={r.p1_name} username={r.p1_username} avatar={r.p1_avatar_url} category={r.p1_category} stats={r.p1_stats} />
                </label>
              );
            })}
            <div className="flex items-center justify-between gap-3 flex-wrap px-4 @xl:px-5 py-3.5">
              <span className="text-[13px] text-secondary">{elegidos.length === 2 ? 'Listo para armar la pareja.' : `Elegí ${2 - elegidos.length === 1 ? 'un jugador más' : '2 jugadores'}.`}</span>
              <Btn variant="primary" onClick={armarPareja} disabled={elegidos.length !== 2} loading={busy === 'pareja'} className="min-h-11 !rounded-xl !tracking-normal">Armar pareja</Btn>
            </div>
          </div>
        ) : (
          <ul className="m-0 p-0 list-none rounded-2xl border border-border-mid bg-surface overflow-hidden">{lista.map(fila)}</ul>
        )}

        {cobradas.length > 0 && (
          <p className="m-0 flex items-center gap-x-2 gap-y-1 flex-wrap text-[13px] text-secondary">
            ¿El torneo no se juega?
            <button type="button" onClick={reintegrarTodo} disabled={busy === 'todo'}
              className="min-h-9 bg-transparent border-0 p-0 text-[13px] font-semibold text-danger font-sans cursor-pointer hover:underline disabled:opacity-50">
              Cancelar y reintegrar todo
            </button>
          </p>
        )}
      </section>

      {rechazo && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-labelledby="rechazo-titulo">
          <div className="w-full sm:max-w-md bg-surface border-t sm:border border-border-strong rounded-t-2xl sm:rounded-2xl p-4 pb-6 flex flex-col gap-3.5">
            <h2 id="rechazo-titulo" className="m-0 font-condensed font-bold text-[18px] text-white">
              Rechazar a {rechazo.p1_name}{rechazo.kind === 'pair' ? ` y ${rechazo.p2_user_name ?? rechazo.p2_name}` : ''}
            </h2>
            <p className="m-0 text-[13px] text-soft">
              Les avisamos que no entraron. El motivo es opcional y lo ven ellos.
              {rechazo.payment_status === 'approved' ? ` Pagaron ${pesos(rechazo.total_amount)} por la app: se les devuelve completo desde tu Mercado Pago.` : ''}
              {rechazo.paid && montoClub(rechazo) ? ` Los ${pesos(montoClub(rechazo))} que pagaron en el club los devolvés vos.` : ''}
            </p>
            <div role="group" aria-label="Motivos rápidos" className="flex gap-2 flex-wrap">
              {MOTIVOS.map((m) => (
                <button key={m} type="button" aria-pressed={motivo === m} onClick={() => setMotivo(m)}
                  className={`h-9 px-3 rounded-full font-sans text-[13px] cursor-pointer ${motivo === m ? 'border border-brand bg-brand/10 text-brand' : 'border border-border-strong bg-transparent text-content'}`}>
                  {m}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rechazo-motivo" className="text-[11px] tracking-wide text-dim font-semibold">MOTIVO</label>
              <textarea id="rechazo-motivo" rows={3} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)}
                className="box-border bg-base border border-border-strong rounded-lg px-3.5 py-3 text-white font-sans text-[14px] resize-none outline-none focus:border-brand" />
              <span className="text-[12px] text-dim text-right">{motivo.length}/200</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Btn onClick={() => setRechazo(null)}>Volver</Btn>
              <Btn variant="danger" loading={busy === rechazo.id}
                onClick={async () => { await decidir(rechazo, 'reject', motivo); setRechazo(null); }}>
                Rechazar
              </Btn>
            </div>
          </div>
        </div>
      )}
      {ficha && <PlayerSheet groupId={tournament.group_id} userId={ficha} onClose={() => setFicha(null)} />}
    </>
  );
}
