import { Link } from 'react-router-dom'
import { Documento, Lista } from './LegalParts'

const VIGENCIA = '20 de diciembre de 2026'

const RESUMEN = [
  'Jugar, inscribirte y ver resultados es gratis. Los planes pagos suman funciones.',
  'Sos responsable de lo que cargás: nombres, resultados y fotos.',
  'Cada organizador define su torneo: formato, reglas, precio y premios.',
  'Cuando pagás una inscripción por la app, el pago va a la cuenta del organizador.',
  'Si cambiamos algo importante de estos términos, te avisamos antes.',
]

const SECCIONES = [
  {
    id: 'servicio',
    title: 'Qué es Padeleando',
    body: (
      <>
        <p className="m-0">
          Padeleando es una plataforma web para organizar y seguir torneos de pádel. Permite armar torneos en
          formato Liga, Americano y Copa, cargar resultados en vivo, ver estadísticas, jugar amistosos,
          inscribirse a torneos y reservar canchas en los clubes que lo ofrecen.
        </p>
        <p className="m-0">
          Usar Padeleando es gratis. Algunas funciones requieren un plan pago. Al usar la plataforma aceptás
          estos términos. Si no estás de acuerdo, no la uses.
        </p>
      </>
    ),
  },
  {
    id: 'cuenta',
    title: 'Tu cuenta',
    body: (
      <>
        <p className="m-0">
          Para inscribirte, organizar o sumar partidos a tu perfil necesitás una cuenta. Cargá datos reales y
          mantenelos al día. Cuidá tu contraseña: sos responsable de lo que se haga con tu cuenta.
        </p>
        <p className="m-0">
          Podés registrarte con email y contraseña, o con tu cuenta de Google. Con Google recibimos tu nombre y
          tu email.
        </p>
        <p className="m-0">
          Podemos suspender o eliminar una cuenta que incumpla estos términos, use la plataforma para algo
          ilegal o cargue datos falsos.
        </p>
      </>
    ),
  },
  {
    id: 'uso',
    title: 'Uso aceptable',
    body: (
      <>
        <p className="m-0">Al usar Padeleando te comprometés a no:</p>
        <Lista items={[
          'Usar la plataforma para fines ilegales.',
          'Entrar a cuentas ajenas sin permiso.',
          'Cargar contenido ofensivo, difamatorio o que infrinja derechos de otras personas.',
          'Cargar resultados falsos o inscribir a alguien sin su consentimiento.',
          'Sobrecargar o interferir con el funcionamiento del servicio.',
          'Copiar, descompilar o intentar extraer el código de la plataforma.',
        ]} />
      </>
    ),
  },
  {
    id: 'contenido',
    title: 'Lo que cargás',
    body: (
      <>
        <p className="m-0">
          Al cargar fotos, nombres, resultados u otro contenido, declarás que tenés derecho a hacerlo y que no
          infringe derechos de otras personas. Podemos quitar contenido que incumpla estos términos sin aviso
          previo.
        </p>
        <p className="m-0">
          Los resultados de un torneo los cargan sus organizadores. Un amistoso cuenta en tu perfil cuando la
          pareja rival confirma el resultado.
        </p>
        <p className="m-0">Las imágenes se guardan en Cloudinary, que tiene sus propias condiciones de uso.</p>
      </>
    ),
  },
  {
    id: 'organizadores',
    title: 'Organizadores y clubes',
    body: (
      <>
        <p className="m-0">
          Cada organizador define su torneo: formato, reglas, fechas, precio, premios y quién puede anotarse. El
          organizador es responsable de llevarlo a cabo como lo anunció.
        </p>
        <p className="m-0">
          Cada club define sus canchas, horarios y precios, y es responsable de las reservas que acepta.
        </p>
        <p className="m-0">
          Padeleando ofrece la herramienta. No organiza los torneos ni administra los clubes, y no es parte del
          acuerdo entre jugadores, organizadores y clubes.
        </p>
      </>
    ),
  },
  {
    id: 'inscripciones',
    title: 'Inscripciones y cobros por la app',
    body: (
      <>
        <p className="m-0">
          Un organizador puede cobrar la inscripción con Mercado Pago, usando su propia cuenta. El pago va a la
          cuenta del organizador. Según el torneo, el jugador paga el total, una seña o paga en el club.
        </p>
        <p className="m-0">
          Una inscripción sin pagar vence a los 30 minutos y libera el lugar.
        </p>
        <p className="m-0">
          Si el organizador rechaza tu inscripción, cancela las inscripciones del torneo o no queda lugar, se te
          devuelve todo lo que pagaste por la app. Si cancelás vos antes de que cierre la inscripción, también,
          salvo que el torneo indique que la seña no se devuelve. Ese aviso se muestra antes de pagar.
        </p>
        <p className="m-0">
          Padeleando cobra al organizador una comisión por cada inscripción pagada por la app. El organizador ve
          el monto antes de activar el cobro y la paga cuando cierra la inscripción. Una comisión impaga a los 7
          días impide crear torneos nuevos hasta pagarla.
        </p>
        <p className="m-0">Padeleando no guarda datos de tarjetas.</p>
      </>
    ),
  },
  {
    id: 'planes',
    title: 'Planes pagos',
    body: (
      <>
        <p className="m-0">
          Los planes pagos suman funciones según tu rol: jugador, organizador o club. Se cobran con Mercado
          Pago. Los precios y las funciones pueden cambiar, con aviso previo a quienes estén suscriptos.
        </p>
        <p className="m-0">
          Si dejás de pagar, no se borra ni se oculta nada de lo que creaste. Sólo no podés crear más de lo que
          permite el plan gratis.
        </p>
      </>
    ),
  },
  {
    id: 'propiedad',
    title: 'Propiedad intelectual',
    body: (
      <p className="m-0">
        El diseño, el código, el logo y los textos de Padeleando son de Padeleando o de sus licenciantes, y están
        protegidos por las leyes de propiedad intelectual. No se pueden reproducir ni usar sin autorización.
      </p>
    ),
  },
  {
    id: 'disponibilidad',
    title: 'Disponibilidad',
    body: (
      <p className="m-0">
        Buscamos que el servicio funcione siempre, pero no lo garantizamos. Puede interrumpirse por
        mantenimiento, actualizaciones, fallas técnicas o causas fuera de nuestro control.
      </p>
    ),
  },
  {
    id: 'responsabilidad',
    title: 'Limitación de responsabilidad',
    body: (
      <>
        <p className="m-0">
          En la máxima medida que permita la ley, Padeleando no responde por daños directos, indirectos o
          consecuentes del uso del servicio, o de no poder usarlo.
        </p>
        <p className="m-0">
          Padeleando no responde por el desarrollo de los torneos, los premios, las reservas ni los
          desacuerdos entre usuarios, ni garantiza la exactitud del contenido que cargan.
        </p>
      </>
    ),
  },
  {
    id: 'cambios',
    title: 'Cambios en el servicio y en estos términos',
    body: (
      <>
        <p className="m-0">Podemos modificar, suspender o discontinuar partes del servicio.</p>
        <p className="m-0">
          Podemos actualizar estos términos. La fecha de vigencia figura arriba. Si el cambio es importante, te
          avisamos por email o con un aviso en la plataforma. Seguir usando Padeleando después del cambio implica
          aceptarlo.
        </p>
      </>
    ),
  },
  {
    id: 'ley',
    title: 'Ley aplicable',
    body: (
      <p className="m-0">
        Estos términos se rigen por las leyes de la República Argentina. Cualquier disputa se somete a los
        tribunales ordinarios de la Ciudad Autónoma de Buenos Aires.
      </p>
    ),
  },
  {
    id: 'contacto',
    title: 'Contacto',
    body: (
      <p className="m-0">
        Escribinos a <a href="mailto:soporte@padeleando.ar">soporte@padeleando.ar</a> o por los canales de la
        página de <Link to="/contacto">contacto</Link>.
      </p>
    ),
  },
]

export default function TermsView() {
  return (
    <Documento
      title="Términos y condiciones"
      vigencia={VIGENCIA}
      bajada="Las reglas para usar Padeleando: tu cuenta, lo que cargás, las inscripciones y los pagos."
      resumen={RESUMEN}
      secciones={SECCIONES}
    />
  )
}
