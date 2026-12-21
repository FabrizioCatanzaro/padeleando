import { Plus, X, Link2, Check } from 'lucide-react';
import { CONTACT_META, CONTACT_TYPES, formatPrice } from '../../utils/signup';
import { levelLabel } from '../../utils/category';
import { depositPerPlayer } from '../../utils/commission';
import CobroDetalle from './CobroDetalle';
import LevelPicker from './LevelPicker';
import MercadoPagoLogo from './MercadoPagoLogo';
import RulesEditor from './RulesEditor';
import Switch from './Switch';
import { ayudaReglamento } from '../../utils/rules';

const INPUT = 'h-10 bg-surface border border-border-mid text-white px-3 font-sans text-[14px] rounded-lg outline-none focus:border-brand';

// ISO → valor de <input type="datetime-local"> en la hora del navegador.
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function Seccion({ titulo, children }) {
  return (
    <section className="flex flex-col pt-7 first:pt-0">
      <h4 className="m-0 pb-1 font-condensed font-bold text-[16px] text-white">{titulo}</h4>
      <div className="flex flex-col divide-y divide-border">{children}</div>
    </section>
  );
}

// Un ajuste: qué es a la izquierda, el control a la derecha. `abajo` ocupa todo el ancho.
function Fila({ titulo, ayuda, control, abajo, sangria = false, enLinea = false }) {
  return (
    <div className={`py-4 flex flex-col gap-3 ${sangria ? 'pl-4 border-l-2 border-l-brand/40 !border-t-0 -mt-2' : ''}`}>
      <div className={`flex gap-3 ${enLinea ? 'flex-row items-center justify-between' : 'flex-col @md:flex-row @md:items-center @md:justify-between @md:gap-6'}`}>
        <div className="min-w-0 flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold text-white">{titulo}</span>
          {ayuda && <span className="text-[13px] text-secondary leading-snug max-w-[44ch]">{ayuda}</span>}
        </div>
        {control && <div className="shrink-0 flex items-center gap-2 flex-wrap">{control}</div>}
      </div>
      {abajo}
    </div>
  );
}

function Segmentos({ label, opciones, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex p-1 gap-1 rounded-lg border border-border-mid bg-surface shrink-0">
      {opciones.map(([v, texto]) => (
        <button
          key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className={`min-h-[32px] px-3 rounded-md border-0 font-sans text-[13px] cursor-pointer transition-colors ${
            value === v ? 'bg-brand text-base font-bold' : 'bg-transparent text-soft hover:text-white'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

function Pesos({ value, onChange, label, placeholder, className = 'w-36' }) {
  return (
    <div className={`relative ${className}`}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-secondary" aria-hidden="true">$</span>
      <input type="number" min="0" inputMode="numeric" aria-label={label} value={value ?? ''} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className={`${INPUT} w-full pl-7`} />
    </div>
  );
}

// Cobro por la app: sólo en un torneo. El Mercado Pago es siempre el del dueño de la categoría.
function CobroOnline({ value, set, cobro, price, unit }) {
  const payer = value.fee_payer ?? 'player';
  const perPlayer = price == null ? null : (unit === 'pair' ? price / 2 : price);
  const type = value.deposit_type ?? null;
  const sena = depositPerPlayer({ price, unit, deposit: type ? { type, value: value.deposit_value } : null });
  const pareja = unit === 'pair';

  if (!cobro.connected) {
    return (
      <Fila titulo="Cobro por la app" abajo={(
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border-strong p-4">
          <MercadoPagoLogo />
          <span className="text-[13px] text-soft leading-snug max-w-[52ch]">
            {!cobro.isOwner
              ? 'Para cobrar por la app, el dueño de la categoría tiene que vincular su Mercado Pago.'
              : cobro.onConnect
                ? 'Vinculá tu Mercado Pago y el jugador paga al anotarse. La plata entra a tu cuenta.'
                : 'Creá el torneo y vinculá tu Mercado Pago desde su solapa Gestión.'}
          </span>
          {cobro.isOwner && cobro.onConnect && (
            <button type="button" onClick={cobro.onConnect}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg bg-brand text-base border-0 font-sans font-bold text-[13px] cursor-pointer">
              <Link2 size={14} /> Vincular Mercado Pago
            </button>
          )}
        </div>
      )} />
    );
  }

  return (
    <>
      <Fila
        enLinea titulo="Cobro por la app"
        ayuda={value.online ? 'El jugador paga con Mercado Pago al anotarse.' : 'El pago lo coordinás vos, por fuera de la app.'}
        control={<Switch checked={!!value.online} onChange={(online) => set({ online })} label="Cobro por la app" />}
      />

      {value.online && (
        <>
          <Fila
            sangria enLinea titulo="Pago total"
            ayuda="Siempre disponible."
            control={<span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-green"><Check size={15} strokeWidth={2.6} aria-hidden="true" /> Incluido</span>}
          />
          <Fila
            sangria enLinea titulo="Seña"
            ayuda={type ? 'El jugador paga una parte por la app y el resto en el club.' : 'Dejá que se anoten pagando solo una parte.'}
            control={<Switch checked={!!type} label="Aceptar seña"
              onChange={(on) => set(on ? { deposit_type: 'percent', deposit_value: value.deposit_value ?? 50 } : { deposit_type: null, deposit_value: null })} />}
            abajo={type && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Segmentos label="La seña es" value={type} onChange={(v) => v !== type && set({ deposit_type: v, deposit_value: null })}
                    opciones={[['percent', '%'], ['amount', '$']]} />
                  {type === 'amount' ? (
                    <Pesos value={value.deposit_value} onChange={(v) => set({ deposit_value: v })} label="Monto de la seña" placeholder="Seña" className="w-32" />
                  ) : (
                    <div className="relative w-24">
                      <input type="number" min="1" max="99" inputMode="numeric" aria-label="Porcentaje de la seña"
                        value={value.deposit_value ?? ''} placeholder="50"
                        onChange={(e) => set({ deposit_value: e.target.value === '' ? null : Number(e.target.value) })}
                        className={`${INPUT} w-full pr-8`} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[14px] text-secondary" aria-hidden="true">%</span>
                    </div>
                  )}
                  <span className="text-[13px] text-soft">
                    {sena != null ? `${formatPrice(pareja ? sena * 2 : sena, unit)}` : type === 'amount' ? (pareja ? 'por pareja' : 'por jugador') : ''}
                  </span>
                </div>
                {price > 0 && value.deposit_value != null && sena == null && (
                  <span role="alert" className="text-[13px] text-danger">La seña tiene que ser menor que el precio.</span>
                )}
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[13.5px] text-content">Se devuelve si el jugador cancela</span>
                    <span className="text-[12.5px] text-secondary">Si rechazás o suspendés el torneo, se devuelve siempre.</span>
                  </span>
                  <Switch checked={value.deposit_refundable !== false} onChange={(v) => set({ deposit_refundable: v })} label="La seña se devuelve si el jugador cancela" />
                </label>
              </div>
            )}
          />
          <Fila
            sangria enLinea titulo="Pago en el club"
            ayuda={value.pay_later ? 'Se anota sin pagar y queda en lista de espera. Sin comisión.' : 'Dejá que se anoten y paguen en el club.'}
            control={<Switch checked={!!value.pay_later} onChange={(v) => set({ pay_later: v })} label="Aceptar pago en el club" />}
          />

          <Fila
            titulo="La comisión de Padeleando la paga"
            ayuda={payer === 'player' ? 'Se suma al precio. El jugador ve un solo total.' : 'Se descuenta de lo que cobrás.'}
            control={<Segmentos label="La comisión de Padeleando la paga" value={payer} onChange={(v) => set({ fee_payer: v })}
              opciones={[['player', 'El jugador'], ['organizer', 'Vos']]} />}
            abajo={(
              <CobroDetalle
                perPlayer={perPlayer} sena={sena} club={!!value.pay_later} refundable={value.deposit_refundable !== false}
                payer={payer} organizerPlan={cobro.organizerPlan} isOwner={cobro.isOwner}
                onPrecio={(p) => { if (p) set({ price: unit === 'pair' ? p * 2 : p, unit }); }}
              />
            )}
          />
        </>
      )}
    </>
  );
}

function Contactos({ value, set, inherited, profile }) {
  const contacts = value.contacts ?? [];
  const usedTypes = new Set(contacts.map((c) => c.type));
  // Un contacto nuevo arranca en un canal que no esté cargado ni venga del perfil.
  const profileTypes = new Set(profile.map((p) => p.type));
  const freeType  = CONTACT_TYPES.find((t) => !usedTypes.has(t) && !profileTypes.has(t));
  // Los del perfil se muestran solos; cargar el mismo canal a mano los reemplaza.
  const fromProfile = profile.filter((p) => !usedTypes.has(p.type));
  const setContact = (i, patch) => set({ contacts: contacts.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) });

  return (
    <div className="flex flex-col gap-2">
      {fromProfile.map((p) => {
        const meta = CONTACT_META[p.type] ?? {};
        const Icon = meta.icon;
        return (
          <div key={`profile-${p.type}`} className="flex items-center gap-2.5 h-10 px-3 rounded-lg bg-surface-alt">
            {Icon && <Icon size={15} className="text-brand shrink-0" />}
            <span className="text-[14px] text-content font-sans truncate flex-1 min-w-0">{p.value}</span>
            <span className="text-[12px] text-secondary shrink-0">De tu perfil</span>
          </div>
        );
      })}

      {contacts.map((c, i) => {
        const meta = CONTACT_META[c.type] ?? {};
        return (
          <div key={i} className="flex gap-2 items-center">
            <select value={c.type} aria-label="Canal" onChange={(e) => setContact(i, { type: e.target.value })}
              className={`${INPUT} px-2 cursor-pointer shrink-0`}>
              {CONTACT_TYPES.map((t) => (
                <option key={t} value={t} disabled={t !== c.type && usedTypes.has(t)}>
                  {CONTACT_META[t].label}{t !== c.type && profileTypes.has(t) && !usedTypes.has(t) ? ' (reemplaza el de tu perfil)' : ''}
                </option>
              ))}
            </select>
            <input value={c.value} aria-label={meta.label} onChange={(e) => setContact(i, { value: e.target.value })}
              placeholder={meta.placeholder} maxLength={80} className={`${INPUT} flex-1 min-w-0`} />
            <button type="button" onClick={() => set({ contacts: contacts.filter((_, idx) => idx !== i) })} aria-label="Quitar contacto"
              className="w-10 h-10 flex items-center justify-center bg-transparent border-0 text-muted hover:text-danger cursor-pointer shrink-0 transition-colors">
              <X size={16} />
            </button>
          </div>
        );
      })}

      {freeType && (
        <button type="button" onClick={() => set({ contacts: [...contacts, { type: freeType, value: '' }] })}
          className="flex items-center gap-1.5 self-start min-h-[36px] text-[13px] text-brand font-semibold hover:text-white cursor-pointer bg-transparent border-0 p-0 transition-colors">
          <Plus size={14} /> Agregar contacto
        </button>
      )}
      {contacts.length === 0 && inherited?.contacts?.length > 0 && (
        <span className="text-[13px] text-secondary">Sin contactos propios se usan los de la categoría.</span>
      )}
      {contacts.length === 0 && !inherited?.contacts?.length && fromProfile.length === 0 && (
        <span className="text-[13px] text-secondary">Cargá tus redes en el perfil y aparecen acá solas.</span>
      )}
    </div>
  );
}

// Inscripción de un torneo o de una categoría. `inherited` es lo de la categoría; null en un campo = heredarlo.
// `cobro` sólo llega en un torneo: { connected, organizerPlan, isOwner, onConnect }.
export default function SignupEditor({ value, onChange, inherited = null, profile = [], conReglamento = true, cobro = null }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const inheritedPrice = inherited && inherited.price != null ? formatPrice(inherited.price, inherited.unit) : null;
  const inheritedLevel = inherited?.level ? levelLabel(inherited.level) : null;
  const capacityUnit = value.capacity_unit ?? inherited?.capacity_unit ?? 'pair';
  const online = !!(cobro?.connected && value.online);

  return (
    <div className="@container flex flex-col">
      <Seccion titulo="Quién se anota">
        <Fila
          enLinea titulo={value.open ? 'Inscripción abierta' : 'Inscripción cerrada'}
          ayuda={value.open ? 'Se anotan desde la app. Vos aprobás cada uno.' : 'Nadie puede anotarse desde la app.'}
          control={<Switch checked={!!value.open} onChange={(open) => set({ open })} label="Inscripción abierta" />}
        />
        <Fila
          titulo="Categoría"
          ayuda="Te marcamos a quien no corresponde. Vos decidís."
          abajo={<LevelPicker value={value.level ?? null} onChange={(level) => set({ level })}
            emptyLabel={inheritedLevel ? `De la categoría: ${inheritedLevel}` : 'Sin categoría'} />}
        />
        {value.open && (
          <>
            <Fila
              titulo="Cupo"
              ayuda={inherited?.capacity && value.capacity == null ? `Usa el de la categoría: ${inherited.capacity}.` : 'Al llenarse, pasan a lista de espera. Vacío: sin cupo.'}
              control={(
                <>
                  <input type="number" min="1" inputMode="numeric" aria-label="Cupo" value={value.capacity ?? ''}
                    onChange={(e) => set({ capacity: e.target.value === '' ? null : Number(e.target.value) })}
                    placeholder={inherited?.capacity ? 'Categoría' : 'Sin cupo'} className={`${INPUT} w-24`} />
                  <Segmentos label="El cupo cuenta" value={capacityUnit} onChange={(v) => set({ capacity_unit: v })}
                    opciones={[['pair', 'Parejas'], ['player', 'Jugadores']]} />
                </>
              )}
            />
            <Fila
              titulo="Cierre"
              ayuda={value.closes_at ? 'Después no se aceptan inscripciones ni bajas.' : 'Sin fecha, la cerrás vos.'}
              control={(
                <>
                  <input id="signup-cierre" type="datetime-local" aria-label="Cierre de la inscripción" value={toLocalInput(value.closes_at)}
                    onChange={(e) => set({ closes_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className={INPUT} />
                  {value.closes_at && (
                    <button type="button" onClick={() => set({ closes_at: null })} aria-label="Quitar cierre"
                      className="w-10 h-10 flex items-center justify-center bg-transparent border-0 text-muted hover:text-white cursor-pointer">
                      <X size={16} />
                    </button>
                  )}
                </>
              )}
            />
          </>
        )}
      </Seccion>

      {value.open && (
        <Seccion titulo="Precio y cobro">
          <Fila
            titulo="Precio"
            ayuda={inheritedPrice && value.price == null ? `Usa el de la categoría: ${inheritedPrice}.` : online ? 'Lo que cobrás vos, sin comisiones. 0 es gratis.' : 'Se muestra en la inscripción. 0 es gratis.'}
            control={(
              <>
                <Pesos value={value.price} onChange={(price) => set({ price })} label="Precio" placeholder={inheritedPrice ? 'Categoría' : 'Sin precio'} />
                {value.price != null && (
                  <Segmentos label="El precio es" value={value.unit ?? 'player'} onChange={(v) => set({ unit: v })}
                    opciones={[['player', 'Por jugador'], ['pair', 'Por pareja']]} />
                )}
              </>
            )}
          />
          {cobro && (
            <CobroOnline
              value={value} set={set} cobro={cobro}
              price={value.price ?? inherited?.price ?? null}
              unit={value.price != null ? (value.unit ?? 'player') : (inherited?.unit ?? 'player')}
            />
          )}
          {cobro && (
            <Fila
              titulo="Otros medios de pago"
              ayuda="Opcional. Por ejemplo, transferencia o efectivo."
              abajo={(
                <textarea value={value.payment_note ?? ''} maxLength={200} rows={2} aria-label="Otros medios de pago"
                  onChange={(e) => set({ payment_note: e.target.value })} placeholder="Transferencia al alias padeleando.torneo"
                  className="bg-surface border border-border-mid text-white px-3 py-2 font-sans text-[14px] rounded-lg outline-none focus:border-brand resize-y" />
              )}
            />
          )}
        </Seccion>
      )}

      {value.open && (
        <Seccion titulo="Contacto">
          <Fila
            titulo="Para consultas"
            ayuda="Las redes de tu perfil se suman solas."
            abajo={<Contactos value={value} set={set} inherited={inherited} profile={profile} />}
          />
        </Seccion>
      )}

      {conReglamento && (
        <Seccion titulo="Reglamento">
          <Fila
            titulo="Reglas del torneo"
            ayuda={ayudaReglamento(value.rules, inherited?.rules)}
            abajo={<RulesEditor value={value.rules} onChange={(rules) => set({ rules })} heredado={inherited?.rules} />}
          />
        </Seccion>
      )}
    </div>
  );
}
