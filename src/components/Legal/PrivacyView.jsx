import { Link } from 'react-router-dom'
import { Documento, Lista, Tabla } from './LegalParts'

const VIGENCIA = '20 de diciembre de 2026'
const MAIL = <a href="mailto:soporte@padeleando.ar">soporte@padeleando.ar</a>

const RESUMEN = [
  'Guardamos lo necesario para que la app funcione y lo que cargás en tu perfil.',
  'Cada dato del perfil indica quién lo ve: todos, los organizadores o sólo vos.',
  'No vendemos tus datos ni usamos cookies de publicidad.',
  'Tu ubicación se usa para buscar cerca tuyo y no se guarda.',
  'Podés pedir una copia de tus datos, corregirlos o borrarlos.',
]

const DATOS = [
  ['Nombre, apellido y usuario', 'Registro', 'Todos'],
  ['Email', 'Registro o Google', 'Sólo vos'],
  ['Contraseña', 'Registro con email', 'Nadie: se guarda cifrada'],
  ['Foto de perfil', 'Opcional', 'Todos'],
  ['Nacionalidad, edad, mano y lado de juego', 'Opcional', 'Todos'],
  ['Redes sociales', 'Opcional', 'Todos'],
  ['WhatsApp', 'Opcional', 'Organizadores de tus categorías y quienes juegan con vos un amistoso. Si lo hacés público, cualquiera con sesión'],
  ['Fecha de nacimiento, género, documento, domicilio y contactos de emergencia', 'Opcional', 'Organizadores de las categorías donde jugás o te inscribiste'],
  ['Partidos, resultados y estadísticas', 'Uso de la app', 'Todos, salvo en categorías privadas. Las estadísticas avanzadas, sólo vos, salvo que las hagas públicas'],
  ['Inscripciones y pagos', 'Uso de la app', 'Vos y los organizadores del torneo'],
  ['Cuenta de Mercado Pago vinculada', 'Organizadores y clubes que cobran', 'Nadie más'],
  ['Dirección IP y datos técnicos', 'Automático', 'Nadie más'],
]

const PROVEEDORES = [
  ['Vercel', 'Publica la web y mide visitas y velocidad sin identificarte', 'Datos técnicos anónimos'],
  ['Render', 'Servidor de la app', 'Datos de uso'],
  ['Neon', 'Base de datos, en San Pablo, Brasil', 'Todos los datos de la app'],
  ['Cloudinary', 'Guarda las imágenes', 'Fotos de perfil, torneos y clubes'],
  ['Resend', 'Envía los emails', 'Nombre y email'],
  ['Google', 'Inicio de sesión con Google', 'Nombre y email de Google'],
  ['Mercado Pago', 'Cobra planes e inscripciones', 'Email y monto'],
]

const SECCIONES = [
  {
    id: 'responsable',
    title: 'Quién es responsable de tus datos',
    body: (
      <p className="m-0">
        El responsable es Padeleando, operado por Fabrizio Catanzaro, con domicilio en Buenos Aires, República
        Argentina. Contacto: {MAIL}.
      </p>
    ),
  },
  {
    id: 'datos',
    title: 'Qué datos guardamos y quién los ve',
    body: (
      <>
        <p className="m-0">
          Al editar tu perfil, cada campo indica quién lo ve. Esta tabla resume todos:
        </p>
        <Tabla columnas={['Dato', 'De dónde sale', 'Quién lo ve']} filas={DATOS} />
        <p className="m-0">
          No guardamos datos de tarjetas: los pagos los procesa Mercado Pago.
        </p>
      </>
    ),
  },
  {
    id: 'finalidad',
    title: 'Para qué los usamos',
    body: (
      <Lista items={[
        'Crear y administrar tu cuenta.',
        'Que puedas jugar, organizar e inscribirte en torneos y amistosos.',
        'Calcular tus estadísticas y las de tus categorías.',
        'Mandarte emails de verificación, recuperación de contraseña e inscripciones.',
        'Avisarte de invitaciones, seguidores, resultados y recordatorios.',
        'Cobrar planes e inscripciones a través de Mercado Pago.',
        'Mantener la seguridad del servicio y cumplir la ley.',
      ]} />
    ),
  },
  {
    id: 'ubicacion',
    title: 'Ubicación',
    body: (
      <p className="m-0">
        Las búsquedas “Cerca de mí” piden permiso a tu navegador para usar tu ubicación. La usamos sólo para esa
        búsqueda y no la guardamos. Podés negar el permiso y buscar igual.
      </p>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies y almacenamiento',
    body: (
      <>
        <p className="m-0">
          Usamos cookies para mantener tu sesión iniciada. Son necesarias para que la app funcione y no se pueden
          leer desde la página.
        </p>
        <p className="m-0">
          Tu navegador guarda algunas preferencias en tu dispositivo, como el tema o un resultado a medio cargar.
          No salen de tu dispositivo.
        </p>
        <p className="m-0">
          Medimos visitas y velocidad con Vercel, sin cookies y sin identificarte. No usamos cookies de
          publicidad: los anuncios de la app son propios, no de redes publicitarias.
        </p>
      </>
    ),
  },
  {
    id: 'proveedores',
    title: 'Proveedores',
    body: (
      <>
        <p className="m-0">Para funcionar usamos estos servicios, cada uno con su propia política de privacidad:</p>
        <Tabla columnas={['Proveedor', 'Para qué', 'Qué datos recibe']} filas={PROVEEDORES} />
        <p className="m-0">No vendemos, alquilamos ni cedemos tus datos con fines publicitarios o comerciales.</p>
      </>
    ),
  },
  {
    id: 'transferencias',
    title: 'Datos fuera de Argentina',
    body: (
      <p className="m-0">
        Algunos proveedores guardan o procesan datos fuera de Argentina, como la base de datos en Brasil.
        Les exigimos garantías de protección adecuadas según las leyes aplicables.
      </p>
    ),
  },
  {
    id: 'retencion',
    title: 'Cuánto tiempo los guardamos',
    body: (
      <>
        <p className="m-0">
          Guardamos tus datos mientras tu cuenta esté activa. Si la eliminás, borramos o anonimizamos tus datos
          personales en un plazo de 30 días, salvo que la ley nos obligue a conservarlos.
        </p>
        <p className="m-0">Los registros técnicos del servidor se borran a los 90 días.</p>
      </>
    ),
  },
  {
    id: 'derechos',
    title: 'Tus derechos',
    body: (
      <>
        <p className="m-0">Según la Ley 25.326 de Protección de Datos Personales, podés pedir:</p>
        <Lista items={[
          <span key="a"><strong>Acceso:</strong> una copia de los datos que tenemos sobre vos.</span>,
          <span key="r"><strong>Rectificación:</strong> corregir datos incorrectos o incompletos.</span>,
          <span key="s"><strong>Supresión:</strong> borrar tus datos.</span>,
          <span key="o"><strong>Oposición:</strong> que dejemos de usarlos en ciertos casos.</span>,
          <span key="p"><strong>Portabilidad:</strong> recibirlos en un formato ordenado.</span>,
        ]} />
        <p className="m-0">
          La mayoría de tus datos los corregís vos en <Link to="/perfil/editar">Editar perfil</Link>. Para el
          resto, escribí a {MAIL} con tu usuario y lo que pedís. Respondemos en un plazo de 30 días hábiles.
        </p>
        <p className="m-0">
          La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, recibe las denuncias
          y reclamos por incumplimiento de las normas de protección de datos personales.
        </p>
      </>
    ),
  },
  {
    id: 'seguridad',
    title: 'Seguridad',
    body: (
      <>
        <p className="m-0">
          Guardamos las contraseñas cifradas, usamos conexiones HTTPS, mantenemos la sesión en cookies que la
          página no puede leer y restringimos el acceso a la base de datos.
        </p>
        <p className="m-0">
          Ningún sistema es infalible. Si encontrás una falla de seguridad, avisanos a {MAIL}.
        </p>
      </>
    ),
  },
  {
    id: 'cambios',
    title: 'Cambios en esta política',
    body: (
      <p className="m-0">
        Podemos actualizar esta política. La fecha de vigencia figura arriba. Si el cambio es importante, te
        avisamos por email o con un aviso en la plataforma.
      </p>
    ),
  },
  {
    id: 'contacto',
    title: 'Contacto y reclamos',
    body: (
      <p className="m-0">
        Escribinos a {MAIL} o por los canales de la página de <Link to="/contacto">contacto</Link>.
      </p>
    ),
  },
]

export default function PrivacyView() {
  return (
    <Documento
      title="Política de privacidad"
      vigencia={VIGENCIA}
      bajada="Qué datos guardamos, quién los ve y cómo podés pedir que los corrijamos o borremos."
      resumen={RESUMEN}
      secciones={SECCIONES}
    />
  )
}
