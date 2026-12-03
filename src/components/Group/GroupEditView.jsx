import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Globe, Lock, Check, Building2, MapPin, X } from 'lucide-react';
import { api } from '../../utils/api';
import { entityClub } from '../../utils/helpers';
import { profileContacts } from '../../utils/signup';
import { useToast } from '../../context/useToast';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { INPUT } from '../ProfileEdit/fields';
import ClubSelector from '../shared/ClubSelector';
import ClubTile from '../shared/ClubTile';
import SignupEditor from '../shared/SignupEditor';
import SignupPricePill from '../shared/SignupPricePill';
import Btn from '../shared/Btn';
import Loader from '../Loader/Loader';
import LazyNotFound from '../NotFound/LazyNotFound';

const EMOJI_LIST = ['🔥','⚡','🚻','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','🎲','🔝','🚨','🌹','🌼','🥑','🍺','🍷','🧉','🍕','❄️','❤️‍🩹','💫','☢️','💸','🗿','♂️','♀️','🪄','🎉','👑'];
const NAME_MAX = 30;
const DESC_MAX = 50;

function groupToForm(g) {
  return {
    name: g.name ?? '',
    description: g.description ?? '',
    is_public: g.is_public ?? true,
    emojis: g.emojis ?? [],
    club: entityClub(g),
    signup: {
      open:     g.signup_open ?? false,
      price:    g.signup_price ?? null,
      unit:     g.signup_price_unit ?? 'player',
      contacts: g.signup_contacts ?? [],
      level:    g.level ?? null,
      capacity: g.signup_capacity ?? null,
      capacity_unit: g.signup_capacity_unit ?? null,
      closes_at: g.signup_closes_at ?? null,
      rules:    g.rules ?? null,
    },
  };
}

function formToPayload(f) {
  return {
    name:        f.name.trim(),
    description: f.description.trim(),
    is_public:   f.is_public,
    emojis:      f.emojis,
    club_id:     f.club?.pending ? null : (f.club?.id ?? null),
    pending_club_request_id: f.club?.pending ? f.club.request_id : null,
    signup_open:       f.signup.open,
    signup_price:      f.signup.price,
    signup_price_unit: f.signup.unit,
    // El backend rechaza un contacto sin valor.
    signup_contacts:   f.signup.contacts.filter((c) => c.value.trim()),
    level:             f.signup.level ?? null,
    signup_capacity:      f.signup.capacity ?? null,
    signup_capacity_unit: f.signup.capacity_unit ?? null,
    signup_closes_at:     f.signup.closes_at ?? null,
    rules:                f.signup.rules ?? null,
  };
}

function Card({ id, title, hint, aside, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-24 border border-border-mid rounded-xl bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-t`} className="m-0 font-condensed font-bold text-[15px] text-white">{title}</h2>
          {hint && <p className="m-0 mt-1.5 text-[13px] text-secondary leading-relaxed">{hint}</p>}
        </div>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Counter({ value, max }) {
  const left = max - value.length;
  return <span className={`text-[12px] tabular-nums ${left <= 5 ? 'text-yellow-400' : 'text-dim'}`}>{value.length}/{max}</span>;
}

function Field({ id, label, value, max, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm text-white">{label}</label>
        <Counter value={value} max={max} />
      </div>
      {children}
    </div>
  );
}

function PrivacyOption({ selected, onSelect, icon, title, hint, tone }) {
  return (
    <button
      type="button" role="radio" aria-checked={selected} onClick={onSelect}
      className={`flex items-start gap-3 text-left rounded-xl border-2 p-3.5 cursor-pointer transition-colors bg-base ${
        selected ? tone.on : 'border-border-mid hover:border-border-strong'
      }`}
    >
      <span className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${selected ? tone.icon : 'bg-surface-alt text-muted'}`}>
        {icon}
      </span>
      <span className="flex flex-col gap-1 min-w-0">
        <span className="flex items-center gap-2 text-[14px] font-semibold text-white">
          {title}
          {selected && <Check size={14} className={tone.text} aria-hidden="true" />}
        </span>
        <span className="text-[12.5px] text-secondary leading-snug">{hint}</span>
      </span>
    </button>
  );
}

function EmojiPicker({ value, onChange }) {
  const toggle = (e) => onChange(value.includes(e) ? value.filter((x) => x !== e) : value.length < 2 ? [...value, e] : value);
  const full = value.length >= 2;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Íconos de la categoría">
        {EMOJI_LIST.map((e) => {
          const on = value.includes(e);
          const off = !on && full;
          return (
            <button
              key={e} type="button" aria-pressed={on} disabled={off} onClick={() => toggle(e)}
              className={`relative w-10 h-10 flex items-center justify-center text-[19px] leading-none rounded-lg border cursor-pointer transition-colors ${
                on ? 'border-brand bg-brand/10' : off ? 'border-transparent opacity-25 cursor-not-allowed bg-transparent' : 'border-transparent bg-transparent hover:bg-surface-alt hover:border-border-strong'
              }`}
            >
              {e}
              {on && (
                <span className="absolute -top-1 -right-1 bg-brand rounded-full w-3.5 h-3.5 flex items-center justify-center">
                  <Check size={8} strokeWidth={3} className="text-base" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="m-0 text-[12px] text-secondary" aria-live="polite">
        {value.length === 0 && 'Sin íconos: se muestra el escudo del club o un ícono genérico.'}
        {value.length === 1 && 'Podés sumar uno más.'}
        {value.length === 2 && 'Llegaste a 2. Tocá uno elegido para cambiarlo.'}
      </p>
    </div>
  );
}

// Lo que ve un jugador en la cabecera de la categoría, con los cambios sin guardar.
function Preview({ form, club }) {
  const pending = form.club?.pending;
  return (
    <div className="rounded-xl border border-border-mid overflow-hidden bg-surface">
      <div
        className="relative p-4"
        style={{
          background:
            'radial-gradient(90% 70% at 10% 0%, color-mix(in srgb, var(--color-brand) 9%, transparent) 0%, transparent 70%),' +
            'linear-gradient(180deg, var(--color-surface-alt) 0%, var(--color-surface) 100%)',
        }}
      >
        <div className="flex items-end gap-3">
          <ClubTile photo={pending ? null : club?.photo_url} emojis={form.emojis} name={club?.name ?? form.name} size={52} />
          <div className="min-w-0">
            <p className="m-0 font-condensed font-bold text-[21px] text-white leading-[1.05] wrap-break-word">
              {form.name.trim() || <span className="text-dim">Sin nombre</span>}
            </p>
            {form.description.trim() && (
              <p className="m-0 mt-1 text-[12.5px] text-secondary wrap-break-word">{form.description}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          {club && !pending && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full border text-brand border-brand/40 bg-brand/8 max-w-full">
              <Building2 size={12} className="shrink-0" /><span className="truncate">{club.name}</span>
            </span>
          )}
          {pending && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full border text-yellow-400 border-yellow-400/40 max-w-full">
              <MapPin size={12} className="shrink-0" /><span className="truncate">{club.name} · pendiente</span>
            </span>
          )}
          <SignupPricePill signup={form.signup} />
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full border ${
            form.is_public ? 'text-cyan border-cyan/40' : 'text-yellow-400 border-yellow-400/40'
          }`}>
            {form.is_public ? <Globe size={12} /> : <Lock size={12} />}
            {form.is_public ? 'Pública' : 'Privada'}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-[12.5px]">
        <span className="text-secondary">Inscripción</span>
        <span className={form.signup.open ? 'text-green font-semibold' : 'text-muted'}>
          {form.signup.open ? 'Abierta' : 'Cerrada'}
        </span>
      </div>
    </div>
  );
}

export default function GroupEditView() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [group, setGroup] = useState(null);
  const [form, setForm] = useState(null);
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.groups.get(groupId)
      .then((g) => {
        if (cancelled) return;
        if (!g.is_owner) { navigate(`/cat/${groupId}`, { replace: true }); return; }
        const f = groupToForm(g);
        setGroup(g); setForm(f); setInitial(JSON.stringify(formToPayload(f)));
      })
      .catch((e) => { if (!cancelled) setError(e.status === 404 ? 'notfound' : e.message); });
    return () => { cancelled = true; };
  }, [groupId, navigate]);

  useDocumentTitle(group ? `Editar ${group.name}` : 'Editar categoría');

  const dirty = useMemo(() => !!form && JSON.stringify(formToPayload(form)) !== initial, [form, initial]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const patch = (p) => setForm((f) => ({ ...f, ...p }));
  const back = `/cat/${groupId}`;

  async function save() {
    if (form.name.trim().length < 2) { setSaveError('Poné un nombre de al menos 2 letras.'); document.getElementById('cat-nombre')?.focus(); return; }
    setSaveError(null);
    setSaving(true);
    try {
      await api.groups.update(groupId, formToPayload(form));
      showToast('Categoría guardada');
      navigate(back);
    } catch (e) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (error === 'notfound') return <LazyNotFound subject="category" />;
  if (error) return <p className="text-danger text-sm p-6">{error}</p>;
  if (!form) return <Loader minHeight="100vh" />;

  const club = form.club;

  return (
    <div className="min-h-screen bg-base text-content font-sans">
      <header className="flex items-center gap-3 flex-wrap px-5 sm:px-7 py-4 border-b border-border">
        <Link to={back} className="inline-flex items-center gap-1.5 text-sm text-content hover:text-white">
          <ChevronLeft size={16} /> Volver a la categoría
        </Link>
        <h1 className="m-0 font-condensed font-black text-[19px] text-white min-w-0 truncate">Editar {group.name}</h1>
      </header>

      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 pt-7 pb-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <aside className="lg:order-2 lg:sticky lg:top-6 flex flex-col gap-2">
          <span className="text-[12px] text-secondary">Así la ven los jugadores</span>
          <Preview form={form} club={club} />
        </aside>

        <div className="lg:order-1 flex flex-col gap-4 min-w-0">
          <Card id="identidad" title="Nombre e íconos" hint="Es lo primero que ven los jugadores en la búsqueda, en su perfil y en cada torneo.">
            <div className="flex flex-col gap-5">
              <Field id="cat-nombre" label="Nombre" value={form.name} max={NAME_MAX}>
                <input
                  id="cat-nombre" value={form.name} maxLength={NAME_MAX} autoComplete="off"
                  onChange={(e) => patch({ name: e.target.value })} placeholder="ej: Liga de los jueves"
                  className={`${INPUT} font-condensed font-bold text-[18px] tracking-wide`}
                />
              </Field>
              <Field id="cat-desc" label="Descripción" value={form.description} max={DESC_MAX}>
                <input
                  id="cat-desc" value={form.description} maxLength={DESC_MAX} autoComplete="off"
                  onChange={(e) => patch({ description: e.target.value })} placeholder="Opcional. ej: 6ta categoría, mixto"
                  className={INPUT}
                />
              </Field>
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-white">Íconos</span>
                  <span className="flex items-center gap-2">
                    <span className="text-[12px] text-dim tabular-nums">{form.emojis.length}/2</span>
                    {form.emojis.length > 0 && (
                      <button type="button" onClick={() => patch({ emojis: [] })}
                        className="inline-flex items-center gap-1 text-[12px] text-soft hover:text-white bg-transparent border-0 p-0 cursor-pointer">
                        <X size={12} /> Quitar
                      </button>
                    )}
                  </span>
                </div>
                <EmojiPicker value={form.emojis} onChange={(emojis) => patch({ emojis })} />
              </div>
            </div>
          </Card>

          <Card id="visibilidad" title="Quién la ve">
            <div role="radiogroup" aria-label="Quién ve la categoría" className="grid gap-2.5 sm:grid-cols-2">
              <PrivacyOption
                selected={form.is_public} onSelect={() => patch({ is_public: true })} icon={<Globe size={17} aria-hidden="true" />} title="Pública"
                hint="Aparece en la búsqueda y en los listados. Se puede marcar como favorita."
                tone={{ on: 'border-cyan', icon: 'bg-cyan/12 text-cyan', text: 'text-cyan' }}
              />
              <PrivacyOption
                selected={!form.is_public} onSelect={() => patch({ is_public: false })} icon={<Lock size={17} aria-hidden="true" />} title="Privada"
                hint="No sale en la búsqueda ni en los listados. El link de un torneo sigue funcionando para quien lo tenga."
                tone={{ on: 'border-yellow-400', icon: 'bg-yellow-400/12 text-yellow-400', text: 'text-yellow-400' }}
              />
            </div>
          </Card>

          <Card id="club" title="Club" hint="Opcional. Los torneos nuevos lo usan como club por defecto y su foto pasa a ser la portada.">
            <ClubSelector value={club} onChange={(c) => patch({ club: c })} />
          </Card>

          <Card id="inscripcion" title="Inscripción" hint="Cada torneo de la categoría la hereda y puede cambiarla.">
            <SignupEditor
              value={form.signup}
              onChange={(signup) => patch({ signup })}
              profile={profileContacts(group.owner_profile)}
            />
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 z-30 border-t border-border-strong bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-6 py-3 flex items-center gap-3">
          <div className="min-w-0 flex-1 text-[13px]" aria-live="polite">
            {saveError
              ? <span role="alert" className="text-danger">{saveError}</span>
              : dirty
                ? <span className="inline-flex items-center gap-2 text-soft"><span className="w-1.5 h-1.5 rounded-full bg-brand" aria-hidden="true" />Cambios sin guardar</span>
                : <span className="text-dim">Sin cambios</span>}
          </div>
          <Btn onClick={() => navigate(back)} disabled={saving}>Cancelar</Btn>
          <Btn variant="primary" icon={Check} onClick={save} loading={saving} disabled={!dirty}>GUARDAR CAMBIOS</Btn>
        </div>
      </div>
    </div>
  );
}
