import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, Check, AlertTriangle, ChevronDown, Clock, CreditCard, FileText, MessageCircle } from 'lucide-react';
import { api } from '../../utils/api';
import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';
import { finalPrice, unitQuote, contactHref, CONTACT_META } from '../../utils/signup';
import { checkRegistrationLevel } from '../../utils/category';
import Btn from '../shared/Btn';
import RegistrationFlow from './RegistrationFlow';
import RulesModal from '../shared/RulesModal';
import EditAvailability from './EditAvailability';
import { Lbl, Grande } from '../Tournament/heroParts';
import { PagasConMercadoPago } from '../shared/MercadoPagoLogo';
import { resumenDisponibilidad } from '../../utils/disponibilidad';
import { pideDatos } from '../../utils/copa';
import { fmtCierre, DISPONIBILIDAD, ESTADO_META, pesos, fmtHoraLimite, montoClub, pierdeSena } from './format';

const DATO = 'flex items-start gap-2.5 text-[13px] text-content leading-snug';

// La inscripción del torneo para quien no lo organiza, en un solo lugar.
// Antes de empezar vive en la tarjeta del encabezado; después, `franja`: una fila a todo el ancho.
export default function RegistrationCard({ tournament, groupName = null, signup: signupBase, franja = false, onEstado }) {
  const { isLoggedIn, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  // El torneo trae un adelanto de lo que dirá /registrations/mine: así la tarjeta no salta al llegar.
  const [data, setData] = useState(() => (tournament.viewer ? { ...tournament.viewer } : null));
  const [flowOpen, setFlowOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState(null);
  const [verReglamento, setVerReglamento] = useState(false);
  const [editarHorarios, setEditarHorarios] = useState(false);

  const load = useCallback(() => {
    if (!isLoggedIn) return;
    api.registrations.mine(tournament.id).then((d) => {
      setData(d);
      // El encabezado muestra un chip con el estado (auditoría UI).
      onEstado?.({ status: d?.registration?.status ?? null, inTournament: !!d?.in_tournament });
    }).catch(() => {});
  }, [isLoggedIn, tournament.id, onEstado]);

  useEffect(() => { load(); }, [load]);

  // Vuelta de Mercado Pago: el aviso del pago puede tardar unos segundos en llegar.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const pago = params.get('pago');
    if (!pago) return;
    showToast(pago === 'error' ? 'El pago no se completó. Podés intentarlo de nuevo.' : 'Pago recibido. El organizador ya puede revisar tu inscripción.',
      pago === 'error' ? 'error' : undefined);
    params.delete('pago');
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params}` : '' }, { replace: true });
    const id = setTimeout(load, 4000);
    return () => clearTimeout(id);
  }, [location.pathname, location.search, navigate, showToast, load]);

  const signup = data?.signup ?? { ...signupBase, open: !!signupBase?.open };
  const reg = data?.registration ?? null;
  const activo = reg && ['awaiting_payment', 'pending', 'approved', 'waitlist'].includes(reg.status);
  const visible = reg && reg.status !== 'cancelled';

  if (data?.can_manage) return null;
  if (!signup.open && !visible) return null;

  const cierre = fmtCierre(signup.closes_at);
  const disp = DISPONIBILIDAD[signup.availability] ?? null;
  const precio = finalPrice(signup);
  const cuotas = unitQuote(signup);
  const check = signup.level && isLoggedIn ? checkRegistrationLevel([user?.category ?? null], signup.level, { solo: true }) : null;
  const rules = signup.rules ?? signupBase?.rules ?? null;

  async function cancelar() {
    if (!reg) return;
    setCancelling(true);
    setError(null);
    if (reg.payment_status === 'approved'
      && !window.confirm(pierdeSena(reg)
        ? `Cancelás la inscripción y la seña de ${pesos(reg.total_amount)} no se devuelve. ¿Seguimos?`
        : 'Cancelás la inscripción y te devolvemos lo que pagaste por la app a tu medio de pago. ¿Seguimos?')) {
      setCancelling(false);
      return;
    }
    try { await api.registrations.cancel(reg.id); load(); }
    catch (e) { setError(e.message); }
    finally { setCancelling(false); }
  }

  // El link se pide al tocar: el organizador pudo cambiar su Mercado Pago después de la inscripción.
  async function pagar() {
    setPagando(true);
    setError(null);
    try { window.location.assign((await api.registrations.checkout(reg.id)).checkout_url); }
    catch (e) { setError(e.message); setPagando(false); load(); }
  }

  const contactos = (signupBase?.contacts ?? []).map((c) => {
    const meta = CONTACT_META[c.type];
    const href = contactHref(c, tournament.name);
    if (!meta || !href) return null;
    const Icon = meta.icon;
    return (
      <a key={c.type} href={href} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border-strong text-content text-[13px] no-underline hover:border-soft hover:text-white transition-colors">
        <Icon size={14} className="shrink-0" />{meta.label}
      </a>
    );
  }).filter(Boolean);

  // El encabezado recorta y difumina lo que tiene adentro: las ventanas salen al body.
  const ventanas = createPortal(
    <>
      {flowOpen && (
        <RegistrationFlow
          tournament={tournament}
          groupName={groupName}
          signup={{ ...signup, rules }}
          contactos={contactos}
          onClose={() => setFlowOpen(false)}
          onDone={(nueva) => {
            setFlowOpen(false);
            // Estado PENDIENTE al instante; la recarga trae el nombre del compañero.
            if (nueva) setData((d) => ({ ...(d ?? {}), signup: d?.signup ?? signup, registration: nueva }));
            showToast(nueva?.pay_at_club ? 'Quedaste en lista de espera. Pagá en el club para que te sumen.' : 'Inscripción enviada. Te avisamos cuando el organizador decida.');
            load();
          }}
        />
      )}
      {editarHorarios && reg && (
        <EditAvailability
          registration={reg}
          userId={user?.id}
          conContacto
          onClose={() => setEditarHorarios(false)}
          onSaved={() => {
            setEditarHorarios(false);
            load();
            showToast('Datos guardados');
          }}
        />
      )}
      {verReglamento && <RulesModal rules={rules} tournamentName={tournament.name} onClose={() => setVerReglamento(false)} />}
    </>, document.body);

  // ── Ya tiene una inscripción: su estado y lo que puede hacer ──────────────
  if (visible) {
    const meta = ESTADO_META[reg.status];
    const pill = <span className={`shrink-0 text-[12px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${meta.color}`}>{meta.label}</span>;
    const quienes = reg.kind === 'pair'
      ? `${user?.name ?? 'Vos'} y ${reg.p2_user_name ?? reg.p2_name ?? 'tu compañero'}`
      : user?.name ?? 'Vos';
    const soyP1 = reg.p1_user_id === user?.id;
    const miDisp = soyP1 ? reg.availability : reg.p2_availability;
    const miWa = soyP1 ? reg.p1_whatsapp : reg.p2_phone;
    const waVisible = soyP1 ? reg.p1_whatsapp_visible : reg.p2_whatsapp_visible;
    const conDatos = activo && pideDatos(tournament) && tournament.status !== 'finished';
    const enClub = activo && !(reg.status === 'waitlist' && reg.pay_at_club && !reg.paid) ? montoClub(reg) : null;
    const pago = {
      approved: `${Number(reg.balance_amount) > 0 ? 'Pagaste la seña:' : 'Pagaste'} ${pesos(reg.total_amount)} por la app.`,
      refunded: `Te devolvimos ${pesos(reg.total_amount)} a tu medio de pago.`,
      refund_failed: 'Tu reintegro quedó pendiente: el organizador lo está resolviendo.',
    }[reg.payment_status];

    const detalle = (
      <>
        <p className="m-0 text-[13px] text-soft leading-relaxed">
          {reg.status === 'awaiting_payment' && `Tenés hasta las ${fmtHoraLimite(reg.payment_expires_at) ?? ''} para pagar. Si no, la inscripción se cancela sola.`}
          {reg.status === 'pending' && 'El organizador todavía no decidió. Te avisamos por la app.'}
          {reg.status === 'approved' && 'Ya tenés tu lugar en el torneo.'}
          {reg.status === 'waitlist' && (!reg.pay_at_club
            ? 'El cupo está lleno. Si se libera un lugar, el organizador puede sumarte.'
            : reg.paid ? 'El organizador ya registró tu pago. Te suma cuando haya lugar.'
              : `Pagá ${pesos(reg.price_amount)} en el club. El organizador te suma cuando recibe el pago.`)}
          {reg.status === 'rejected' && (reg.reject_reason?.trim() || 'El organizador no cargó un motivo.')}
        </p>
        {reg.status === 'awaiting_payment' && soyP1 && (
          <Btn variant="primary" full icon={CreditCard} onClick={pagar} loading={pagando} className="min-h-11 !rounded-xl">
            Pagar {reg.total_amount ? pesos(reg.total_amount) : ''}
          </Btn>
        )}
        {reg.status === 'awaiting_payment' && soyP1 && <PagasConMercadoPago />}
        {(pago || enClub || conDatos) && (
          <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
            {pago && <span className={DATO}><CreditCard size={15} className="shrink-0 mt-px text-soft" aria-hidden="true" />{pago}</span>}
            {enClub && (
              <span className={DATO}><Building2 size={15} className="shrink-0 mt-px text-soft" aria-hidden="true" />{reg.paid ? `Pagaste ${pesos(enClub)} en el club.` : `Te falta pagar ${pesos(enClub)} en el club.`}</span>
            )}
            {conDatos && (
              <>
                <span className={DATO}>
                  <Clock size={15} className="shrink-0 mt-px text-soft" aria-hidden="true" />
                  <span className="min-w-0">{resumenDisponibilidad(miDisp) || 'Horarios sin cargar'}{miDisp?.note && <span className="block text-secondary">{miDisp.note}</span>}</span>
                </span>
                <span className={DATO}>
                  <MessageCircle size={15} className="shrink-0 mt-px text-soft" aria-hidden="true" />
                  <span className="flex-1 min-w-0">{miWa || 'WhatsApp sin cargar'}{miWa && <span className="block text-secondary">{waVisible ? 'Lo ven los jugadores' : 'Solo lo ven los organizadores'}</span>}</span>
                  <button type="button" onClick={() => setEditarHorarios(true)}
                    className="shrink-0 self-end min-h-8 bg-transparent border-0 p-0 text-[13px] text-brand font-semibold cursor-pointer hover:underline">
                    Editar datos
                  </button>
                </span>
              </>
            )}
          </div>
        )}
        {reg.status === 'rejected' && signup.open && (
          <Btn variant="primary" full onClick={() => setFlowOpen(true)} className="min-h-11 !rounded-xl">Inscribirme de nuevo</Btn>
        )}
        {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
        {activo && (signup.open || reg.status === 'awaiting_payment') && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button type="button" onClick={cancelar} disabled={cancelling}
              className="min-h-9 bg-transparent border-0 p-0 text-[13px] font-semibold text-danger cursor-pointer hover:underline disabled:opacity-50">
              Cancelar inscripción
            </button>
            {cierre && <span className="text-[12px] text-secondary">Hasta el {cierre}</span>}
          </div>
        )}
      </>
    );

    if (franja) {
      return (
        <details aria-label="Tu inscripción" open={reg.status === 'awaiting_payment'}
          className="group mx-4 sm:mx-6 lg:mx-10 my-4 bg-surface border border-border-mid rounded-2xl">
          <summary className="flex items-center gap-3 px-4 sm:px-5 min-h-14 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 text-[14px] font-bold text-white truncate"><span className="hidden sm:inline">Tu inscripción: </span>{quienes}</span>
            {pill}
            <span className="flex-1" />
            <span className="hidden sm:inline text-[13px] font-semibold text-brand group-open:hidden">Ver detalle</span>
            <ChevronDown size={16} className="shrink-0 text-soft transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="px-4 sm:px-5 pb-4 flex flex-col gap-3.5 max-w-xl">{detalle}</div>
          {ventanas}
        </details>
      );
    }
    return (
      <>
        <div className="flex items-center justify-between gap-3"><Lbl>Tu inscripción</Lbl>{pill}</div>
        <span className="font-condensed font-bold text-[17px] leading-snug text-white text-balance">{quienes}</span>
        {reg.kind !== 'pair' && <span className="text-[13px] text-soft -mt-2.5">Buscás pareja</span>}
        {detalle}
        {ventanas}
      </>
    );
  }

  // ── Inscripción abierta ───────────────────────────────────────────────────
  const completo = signup.availability === 'full';
  const yaJuega = !!data?.in_tournament;
  const boton = yaJuega ? (
    <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-green"><Check size={16} strokeWidth={2.6} aria-hidden="true" /> Ya jugás este torneo</span>
  ) : (
    <Btn variant="primary" full={!franja} className={`min-h-11 !rounded-xl ${franja ? 'shrink-0 !px-6' : ''}`}
      onClick={() => (isLoggedIn ? setFlowOpen(true) : navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`))}>
      {completo ? 'Anotarme en lista de espera' : 'Inscribirme'}
    </Btn>
  );
  const condiciones = [
    !isLoggedIn && 'Necesitás una cuenta para anotarte.',
    signup.online
      ? (cuotas?.deposit && signup.deposit_refundable === false
        ? 'Pagás al inscribirte. Si el organizador te rechaza, te devolvemos todo. Si cancelás vos, la seña no se devuelve.'
        : 'Pagás al inscribirte. Si el organizador te rechaza o cancelás antes del cierre, te devolvemos lo que pagaste.')
      : 'El organizador aprueba cada inscripción.',
    signup.payment_note && `Otros medios de pago: ${signup.payment_note}`,
  ].filter(Boolean).join(' ');
  const formas = [
    cuotas?.deposit && `Te anotás con una seña de ${pesos(cuotas.deposit.total)}. El resto, en el club.`,
    cuotas?.club != null && `También podés pagar ${pesos(cuotas.club)} en el club: quedás en lista de espera.`,
  ].filter(Boolean);
  const formasDePago = formas.length > 0 && !yaJuega && (
    <span className="flex flex-col gap-1 text-[13.5px] text-content leading-snug">{formas.map((f) => <span key={f}>{f}</span>)}</span>
  );
  const nivel = check?.issues.length > 0 && !yaJuega && (
    <span className="flex items-start gap-2 text-[13px] text-amber-300 leading-snug"><AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {check.issues[0]}</span>
  );
  const enlaces = (contactos.length > 0 || rules) && (
    <div className="flex gap-2 flex-wrap">
      {contactos}
      {rules && franja && (
        <button type="button" onClick={() => setVerReglamento(true)}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border-strong bg-transparent text-content text-[13px] font-sans cursor-pointer hover:border-soft hover:text-white transition-colors">
          <FileText size={14} aria-hidden="true" /> Reglamento
        </button>
      )}
    </div>
  );
  const cupo = disp && <span className={`shrink-0 text-[12px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${disp.color}`}>{disp.texto}</span>;

  if (franja) {
    return (
      <section aria-label="Inscripción" className="mx-4 sm:mx-6 lg:mx-10 my-4 p-4 sm:px-5 bg-surface border border-border-mid rounded-2xl flex flex-col gap-3.5 lg:flex-row lg:items-center lg:gap-8">
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[15px] font-bold text-white">Inscripción abierta{precio ? `: ${precio}` : ''}</span>{cupo}
            {signup.online && <PagasConMercadoPago />}
          </div>
          <span className="text-[13px] text-secondary leading-relaxed max-w-[70ch]">{cierre ? `Cierra el ${cierre}. ` : ''}{condiciones}</span>
          {formasDePago}
          {nivel}
        </div>
        {enlaces}
        {boton}
        {ventanas}
      </section>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3"><Lbl>Inscripción</Lbl>{cupo}</div>
      <Grande>{precio ? precio.replace(/ por .*/, '') : 'Abierta'}</Grande>
      {(cierre || precio?.includes(' por ')) && (
        <span className="text-[13px] text-soft -mt-2">
          {[precio?.includes(' por ') && precio.replace(/^\S+ /, ''), cierre && `cierra el ${cierre}`].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}
        </span>
      )}
      {formasDePago}
      {nivel}
      {boton}
      {signup.online && <PagasConMercadoPago />}
      <span className="text-[12.5px] text-secondary leading-relaxed">{condiciones}</span>
      {enlaces}
      {ventanas}
    </>
  );
}
