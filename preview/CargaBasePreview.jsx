import React, { useState } from "react";

// Vista previa autónoma: solo requiere React. Datos ilustrativos; sin Supabase.
const activities = [
  {
    id: 1,
    name: "Instalación de faena",
    unit: "glb",
    price: 61126.6,
    category: "Preliminares",
  },
  {
    id: 2,
    name: "Replanteo",
    unit: "glb",
    price: 1850,
    category: "Preliminares",
  },
  {
    id: 3,
    name: "Retiro de capa vegetal",
    unit: "m²",
    price: 18.5,
    category: "Movimiento de tierras",
  },
  {
    id: 4,
    name: "Excavación manual para bases",
    unit: "m³",
    price: 145,
    category: "Movimiento de tierras",
  },
  {
    id: 5,
    name: "Hormigón H21 para base de grupo generador",
    unit: "m³",
    price: 1240,
    category: "Hormigones",
  },
  {
    id: 6,
    name: "Provisión e instalación de tubos PVC de 6 pulgadas",
    unit: "m",
    price: 168,
    category: "Instalaciones",
  },
];
const initialItems = activities
  .slice(0, 5)
  .map((a, i) => ({ ...a, quantity: [1, 1, 150, 50, 15][i] }));
const format = (v, currency = "BOB") =>
  new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(v);
const icons = {
  home: "◫",
  projects: "▤",
  library: "▦",
  resources: "◇",
  budget: "≡",
};

export default function CargaBasePreview() {
  const [page, setPage] = useState("home");
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [currency, setCurrency] = useState("BOB");
  const [markup, setMarkup] = useState(0);
  const [round, setRound] = useState(false);
  const [step, setStep] = useState(5);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [library, setLibrary] = useState(activities);
  const [newActivity, setNewActivity] = useState(false);
  const [draft, setDraft] = useState({ name: "", unit: "m³", price: "" });
  const price = (value) => {
    const adjusted = value * (1 + Number(markup || 0) / 100);
    return round && Number(step) > 0
      ? Math.ceil(adjusted / Number(step)) * Number(step)
      : adjusted;
  };
  const total = items.reduce((sum, a) => sum + price(a.price) * a.quantity, 0);
  const original = items.reduce((sum, a) => sum + a.price * a.quantity, 0);
  const navigate = (next) => {
    setPage(next);
    setQuery("");
    setMobileMenu(false);
    setNotice("");
  };
  const update = (id, field, value) => {
    setItems(
      items.map((a) =>
        a.id === id ? { ...a, [field]: Math.max(0, Number(value)) } : a,
      ),
    );
    setSaved(false);
  };
  const notify = (text) => {
    setNotice(text);
  };
  const add = (activity) => {
    if (items.some((a) => a.id === activity.id)) {
      notify(
        "Esta actividad ya está en el presupuesto. Podés modificar su cantidad.",
      );
      return;
    }
    setItems([...items, { ...activity, quantity: 1 }]);
    setSaved(false);
    setShowAdd(false);
  };
  const download = () => {
    const data = {
      aviso:
        "Datos ilustrativos de la vista previa; no es un presupuesto validado",
      currency,
      markup,
      rounding: round ? Number(step) : 0,
      items,
      total,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "CargaBase-vista-previa.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(
      "Se descargó una copia JSON de la demostración. La aplicación completa exporta Excel.",
    );
  };
  const navItems = [
    ["home", "Resumen"],
    ["projects", "Mis proyectos"],
    ["library", "Biblioteca de APU"],
    ["resources", "Insumos"],
    ["budget", "Presupuesto actual"],
  ];

  return (
    <div className="cb">
      <style>{styles}</style>
      <aside className={mobileMenu ? "sidebar open" : "sidebar"}>
        <a
          className="logo"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("home");
          }}
        >
          <span className="logo-mark">▰</span>CargaBase
          <span className="logo-dot">.</span>
        </a>
        <div className="workspace">
          <span className="workspace-icon">LC</span>
          <div>
            <b>Mi espacio de trabajo</b>
            <small>Biblioteca y proyectos personales</small>
          </div>
          <span>⌄</span>
        </div>
        <div className="nav-caption">ESPACIO DE TRABAJO</div>
        <nav>
          {navItems.map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "nav-item active" : "nav-item"}
              onClick={() => navigate(key)}
            >
              <span>{icons[key]}</span>
              {label}
              {key === "projects" && <em>1</em>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="online">
            <i />
            Conectado · PWA
          </div>
          <div className="profile">
            <div className="avatar">LC</div>
            <div>
              <b>Mi cuenta</b>
              <small>Administrador</small>
            </div>
            <span>⚙</span>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div>
            <button
              className="menu-toggle"
              aria-label="Abrir menú"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              ☰
            </button>
            <span className="breadcrumb">
              Mi espacio <span>/</span>{" "}
              <b>{navItems.find((a) => a[0] === page)?.[1]}</b>
            </span>
          </div>
          <span className="preview-badge">
            <i />
            Vista previa interactiva
          </span>
        </header>
        <main>
          <div className="demo-note">
            Datos de demostración · No representan el presupuesto validado de
            San Matías. Los cambios se conservan solo mientras esta vista está
            abierta.
          </div>
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button aria-label="Cerrar aviso" onClick={() => setNotice("")}>
                ×
              </button>
            </div>
          )}
          {page === "home" && (
            <>
              <div className="page-title">
                <div>
                  <div className="eyebrow">
                    CADA OBRA EMPIEZA CON UNA BUENA BASE
                  </div>
                  <h1>Tu obra, en números claros.</h1>
                  <p>Del análisis de precios a tu próxima propuesta.</p>
                </div>
                <button
                  className="primary"
                  onClick={() => navigate("projects")}
                >
                  ＋ Preparar presupuesto
                </button>
              </div>
              <section className="stats">
                <Metric
                  label="PROYECTOS EN MARCHA"
                  value="1"
                  caption="Tu espacio, organizado por obra"
                  icon="▤"
                />
                <Metric
                  label="ÚLTIMO PRESUPUESTO"
                  value={format(total, currency)}
                  caption="Ampliación San Matías · borrador"
                  icon="↗"
                />
                <Metric
                  label="ACTIVIDADES DISPONIBLES"
                  value={String(library.length).padStart(2, "0")}
                  caption="Tu biblioteca crece con cada obra"
                  icon="▦"
                />
              </section>
              <section className="hero">
                <div className="hero-content">
                  <span className="pill">MENOS PLANILLAS. MÁS CONTROL.</span>
                  <h2>
                    La experiencia de tus obras,
                    <br />
                    lista para la próxima.
                  </h2>
                  <p>
                    Reutilizá tus APU, ajustá cantidades y entendé tus costos
                    antes de enviar una cotización.
                  </p>
                  <button
                    className="light-btn"
                    onClick={() => navigate("library")}
                  >
                    Explorar mi biblioteca <span>↗</span>
                  </button>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="grid-floor" />
                  <div className="building b1" />
                  <div className="building b2" />
                  <div className="building b3" />
                  <div className="floating-tag">
                    <span>✓</span> Cada recurso cuenta
                  </div>
                </div>
              </section>
              <div className="section-heading">
                <h2>Retomá donde quedaste</h2>
                <button
                  className="text-btn"
                  onClick={() => navigate("projects")}
                >
                  Ver proyectos →
                </button>
              </div>
              <ProjectCard
                total={total}
                currency={currency}
                onOpen={() => navigate("budget")}
              />
              <div className="section-heading">
                <h2>Una forma más simple de presupuestar</h2>
                <span className="muted">De tu biblioteca a la propuesta</span>
              </div>
              <section className="steps">
                {[
                  [
                    "01",
                    "Armá tu base",
                    "Guardá insumos, precios y rendimientos una sola vez.",
                  ],
                  [
                    "02",
                    "Definí tu obra",
                    "Elegí actividades y cargá los volúmenes a ejecutar.",
                  ],
                  [
                    "03",
                    "Cotizá con claridad",
                    "Revisá el desglose, los ajustes y tu utilidad estimada.",
                  ],
                ].map(([n, title, description]) => (
                  <article key={n}>
                    <span>{n}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </article>
                ))}
              </section>
            </>
          )}
          {page === "projects" && (
            <>
              <Title
                eyebrow="CADA OBRA, SU HISTORIA"
                title="Mis proyectos"
                description="Presupuestos independientes. Precios que conservan su contexto."
              />
              <ProjectCard
                total={total}
                currency={currency}
                onOpen={() => navigate("budget")}
              />
              <div className="empty-hint">
                <span>＋</span>
                <h3>Tu próxima obra empieza acá</h3>
                <p>
                  En la aplicación completa podrás crear proyectos con su
                  cliente, ubicación y moneda.
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    navigate("budget");
                    notify(
                      "Abrimos el presupuesto de ejemplo para explorar el flujo.",
                    );
                  }}
                >
                  Explorar un presupuesto
                </button>
              </div>
            </>
          )}
          {page === "library" && (
            <>
              <div className="page-title">
                <Title
                  eyebrow="CONSTRUIDA CON TU EXPERIENCIA"
                  title="Biblioteca de APU"
                  description="Actividades listas para reutilizar. Cada una con sus propios recursos."
                />
                <button
                  className="primary"
                  onClick={() => setNewActivity(!newActivity)}
                >
                  ＋ Nueva actividad
                </button>
              </div>
              {newActivity && (
                <form
                  className="panel activity-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setLibrary([
                      ...library,
                      {
                        id: Date.now(),
                        name: draft.name,
                        unit: draft.unit,
                        price: Number(draft.price),
                        category: "Mi biblioteca",
                      },
                    ]);
                    setNewActivity(false);
                    setDraft({ name: "", unit: "m³", price: "" });
                    notify(
                      "Actividad ilustrativa añadida a esta vista previa.",
                    );
                  }}
                >
                  <h3>Nueva actividad de ejemplo</h3>
                  <div className="form-grid">
                    <label>
                      Descripción
                      <input
                        required
                        value={draft.name}
                        onChange={(e) =>
                          setDraft({ ...draft, name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Unidad
                      <input
                        required
                        value={draft.unit}
                        onChange={(e) =>
                          setDraft({ ...draft, unit: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Precio de ejemplo
                      <input
                        required
                        min="0"
                        step="any"
                        type="number"
                        value={draft.price}
                        onChange={(e) =>
                          setDraft({ ...draft, price: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <small>
                    La app completa calcula este precio desde recursos y reglas
                    del APU.
                  </small>
                  <button className="primary">Añadir a la demostración</button>
                </form>
              )}
              <div className="search-bar">
                <span>⌕</span>
                <input
                  aria-label="Buscar actividades"
                  placeholder="Buscar por actividad o categoría…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <span className="muted">{library.length} actividades</span>
              </div>
              <div className="activity-grid">
                {library
                  .filter((a) =>
                    (a.name + a.category)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )
                  .map((a) => (
                    <article className="activity-card" key={a.id}>
                      <div className="activity-top">
                        <span className="resource-icon">▦</span>
                        <span className="tag">Personal</span>
                      </div>
                      <small>{a.category}</small>
                      <h3>{a.name}</h3>
                      <div className="activity-price">
                        <b>{format(a.price, currency)}</b>
                        <small>por {a.unit}</small>
                      </div>
                      <button
                        className="secondary"
                        onClick={() => {
                          add(a);
                          navigate("budget");
                        }}
                      >
                        Usar en presupuesto ↗
                      </button>
                    </article>
                  ))}
              </div>
            </>
          )}
          {page === "resources" && (
            <>
              <Title
                eyebrow="EL PUNTO DE PARTIDA DE CADA APU"
                title="Insumos y precios"
                description="Una referencia clara para materiales, mano de obra y equipos."
              />
              <div className="panel table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>RECURSO</th>
                      <th>CATEGORÍA</th>
                      <th>UNIDAD</th>
                      <th>PRECIO ILUSTRATIVO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Cemento Portland", "Material", "bolsa", 65],
                      ["Arena fina", "Material", "m³", 220],
                      ["Oficial albañil", "Mano de obra", "h", 28],
                      ["Ayudante", "Mano de obra", "h", 20],
                      ["Mezcladora de hormigón", "Equipo", "h", 25],
                    ].map(([name, category, unit, value]) => (
                      <tr key={name}>
                        <td>
                          <b>{name}</b>
                        </td>
                        <td>
                          <span className="tag">{category}</span>
                        </td>
                        <td>{unit}</td>
                        <td>{format(Number(value), currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="info-note">
                Los precios mostrados son ejemplos de interfaz. En la aplicación
                completa cada usuario registra sus precios y cada presupuesto
                conserva una copia.
              </div>
            </>
          )}
          {page === "budget" && (
            <>
              <div className="page-title">
                <div>
                  <div className="eyebrow">
                    MIS PROYECTOS / AMPLIACIÓN SAN MATÍAS
                  </div>
                  <h1>
                    Presupuesto de obra{" "}
                    <span className="tag draft">Borrador</span>
                  </h1>
                  <p>
                    Versión 01 <span className="separator">·</span> San Matías,
                    Bolivia <span className="separator">·</span> Plazo
                    ilustrativo: 45 días
                  </p>
                </div>
                <div className="actions">
                  <button className="secondary" onClick={download}>
                    ↓ Descargar demo
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      setSaved(true);
                      notify(
                        "Borrador marcado como guardado en esta demostración. No se envió a una base de datos.",
                      );
                    }}
                  >
                    {saved ? "✓ Guardado en demo" : "Guardar borrador"}
                  </button>
                </div>
              </div>
              <div className="budget-layout">
                <section>
                  <div className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Actividades y cantidades</h2>
                        <p>Los volúmenes definen tu propuesta.</p>
                      </div>
                      <button
                        className="text-btn"
                        onClick={() => setShowAdd(!showAdd)}
                      >
                        ＋ Agregar
                      </button>
                    </div>
                    {showAdd && (
                      <div className="add-picker">
                        <select
                          aria-label="Seleccionar actividad"
                          defaultValue=""
                          onChange={(e) => {
                            const activity = library.find(
                              (a) => a.id === Number(e.target.value),
                            );
                            if (activity) add(activity);
                          }}
                        >
                          <option value="" disabled>
                            Elegí una actividad…
                          </option>
                          {library.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="table-scroll">
                      <table className="budget-table">
                        <thead>
                          <tr>
                            <th>ACTIVIDAD</th>
                            <th>UN.</th>
                            <th>CANTIDAD</th>
                            <th>P. UNITARIO</th>
                            <th>PARCIAL</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((a, i) => (
                            <tr key={a.id}>
                              <td>
                                <small className="item-number">
                                  {String(i + 1).padStart(2, "0")}
                                </small>
                                <b>{a.name}</b>
                              </td>
                              <td>{a.unit}</td>
                              <td>
                                <input
                                  aria-label={`Cantidad de ${a.name}`}
                                  className="quantity"
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={a.quantity}
                                  onChange={(e) =>
                                    update(a.id, "quantity", e.target.value)
                                  }
                                />
                              </td>
                              <td>{format(price(a.price), currency)}</td>
                              <td>
                                <b>
                                  {format(
                                    price(a.price) * a.quantity,
                                    currency,
                                  )}
                                </b>
                              </td>
                              <td>
                                <button
                                  className="remove"
                                  aria-label={`Quitar ${a.name}`}
                                  onClick={() => {
                                    setItems(
                                      items.filter((x) => x.id !== a.id),
                                    );
                                    setSaved(false);
                                  }}
                                >
                                  ×
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {!items.length && (
                        <p className="info-note">
                          Añadí una actividad para comenzar.
                        </p>
                      )}
                    </div>
                    <div className="table-footer">
                      <span>{items.length} actividades seleccionadas</span>
                      <span>Precios de ejemplo por unidad de obra</span>
                    </div>
                  </div>
                  <div className="panel adjustment-panel">
                    <h2>Tu precio, tus decisiones</h2>
                    <p>
                      Los ajustes son opcionales y se muestran por separado.
                    </p>
                    <div className="form-grid">
                      <label>
                        Mayoración adicional
                        <div className="input-suffix">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={markup}
                            onChange={(e) => {
                              setMarkup(Math.max(0, Number(e.target.value)));
                              setSaved(false);
                            }}
                          />
                          <span>%</span>
                        </div>
                      </label>
                      <label className="toggle-label">
                        <span>¿Deseás redondear tus precios?</span>
                        <input
                          type="checkbox"
                          checked={round}
                          onChange={(e) => {
                            setRound(e.target.checked);
                            setSaved(false);
                          }}
                        />
                        <span className="toggle">
                          <i />
                        </span>
                      </label>
                      {round && (
                        <label>
                          Al siguiente múltiplo de
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={step}
                            onChange={(e) => {
                              setStep(e.target.value);
                              setSaved(false);
                            }}
                          />
                        </label>
                      )}
                    </div>
                    <div className="info-note compact">
                      La mayoración se aplica al precio unitario y después se
                      redondea hacia arriba al múltiplo elegido.
                    </div>
                  </div>
                </section>
                <aside className="summary-panel">
                  <span className="eyebrow">RESUMEN DE LA PROPUESTA</span>
                  <h2>Los números de tu obra</h2>
                  <label>
                    Moneda de visualización
                    <select
                      value={currency}
                      onChange={(e) => {
                        setCurrency(e.target.value);
                        setSaved(false);
                      }}
                    >
                      {["BOB", "USD", "EUR", "ARS", "CLP", "PEN"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <small className="currency-note">
                    Esta demo cambia la etiqueta, no convierte importes. En la
                    app los insumos deben coincidir con la moneda del
                    presupuesto.
                  </small>
                  <div className="summary-row">
                    <span>Partidas originales</span>
                    <b>{format(original, currency)}</b>
                  </div>
                  <div className="summary-row">
                    <span>Mayoración y redondeo</span>
                    <b>{format(total - original, currency)}</b>
                  </div>
                  <div className="summary-total">
                    <span>PRECIO DE VENTA ESTIMADO</span>
                    <strong>{format(total, currency)}</strong>
                    <small>
                      {items.length} actividades · {currency}
                    </small>
                  </div>
                  <div className="summary-tip">
                    <span>◇</span>
                    <p>
                      En la app completa verás materiales, mano de obra,
                      equipos, indirectos y utilidad a partir de cada APU.
                    </p>
                  </div>
                  <button className="primary full" onClick={download}>
                    Descargar datos de ejemplo ↗
                  </button>
                  <small className="private-note">
                    ♧ Tu presupuesto es privado
                  </small>
                </aside>
              </div>
            </>
          )}
          <footer>
            <span>
              CargaBase<span className="logo-dot">.</span>{" "}
              <span className="muted">Una base sólida para cada obra.</span>
            </span>
            <span>Vista de diseño · Sin conexión a Supabase</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
function Metric({ label, value, caption, icon }) {
  return (
    <article className="metric">
      <div>
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <strong>{value}</strong>
      <small>{caption}</small>
    </article>
  );
}
function Title({ eyebrow, title, description }) {
  return (
    <div className="title-block">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
function ProjectCard({ total, currency, onOpen }) {
  return (
    <article className="project-card">
      <div className="project-visual">
        <span>SM</span>
        <div className="visual-lines" />
      </div>
      <div className="project-details">
        <div className="project-title">
          <h3>Ampliación San Matías</h3>
          <span className="tag draft">Borrador</span>
        </div>
        <p>
          Obra civil <span>·</span> San Matías, Bolivia
        </p>
        <div className="project-meta">
          <span>◷ 45 días previstos</span>
          <span>▤ Versión 01</span>
        </div>
      </div>
      <div className="project-amount">
        <small>PROPUESTA ESTIMADA</small>
        <strong>{format(total, currency)}</strong>
        <button className="text-btn" onClick={onOpen}>
          Continuar presupuesto →
        </button>
      </div>
    </article>
  );
}
const styles = `
.cb{--green:#21594a;--ink:#20372e;--muted:#7b877e;--border:#e5e9e0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink);background:#f7f8f4;min-height:100vh;display:flex;font-size:14px;line-height:1.5}.cb *{box-sizing:border-box}.cb button,.cb input,.cb select{font:inherit}.cb button{cursor:pointer}.cb button:focus-visible,.cb a:focus-visible{outline:3px solid #bb9a52;outline-offset:3px}.cb button{transition:background .15s,transform .15s}.cb button:hover{filter:brightness(.96)}.cb h1,.cb h2,.cb h3,.cb p{margin:0}.cb h1{font-size:clamp(27px,3vw,37px);letter-spacing:-1.3px;line-height:1.3;font-weight:650}.cb h2{font-size:19px;letter-spacing:-.5px;font-weight:600}.cb h3{font-size:16px;font-weight:600}.cb p{color:var(--muted)}.cb small{font-size:11px}.sidebar{width:250px;flex-shrink:0;background:#fff;border-right:1px solid var(--border);height:100vh;position:sticky;top:0;display:flex;flex-direction:column;padding:30px 19px}.logo{display:flex;align-items:center;text-decoration:none;color:var(--ink);font-weight:750;font-size:26px;letter-spacing:-1.1px;padding:0 10px}.logo-mark{font-size:31px;color:var(--green);margin-right:10px;transform:rotate(-8deg)}.logo-dot{color:#a7bb82}.workspace{margin:32px 0 32px;padding:13px 9px;border:1px solid var(--border);border-radius:8px;display:flex;gap:9px;align-items:center;font-size:10px}.workspace small{display:block;font-size:8px;color:var(--muted)}.workspace>span:last-child{margin-left:auto}.workspace-icon{padding:8px;background:#e9eee3;border-radius:5px;font-weight:700;color:var(--green)}.nav-caption{font-size:9px;font-weight:600;letter-spacing:1.4px;color:#9bA598;padding:0 13px;margin-bottom:13px}.cb nav{display:grid;gap:6px}.nav-item{width:100%;display:flex;gap:12px;align-items:center;text-align:left;background:none;border:0;padding:12px 14px;border-radius:7px;color:#778278;font-size:12px!important}.nav-item>span{font-size:20px;line-height:1}.nav-item.active{background:#eef3e9;color:var(--green);font-weight:600}.nav-item em{font-style:normal;font-size:10px;margin-left:auto;background:#edf0e8;border-radius:4px;padding:1px 7px}.sidebar-bottom{margin-top:auto}.online{display:flex;align-items:center;gap:7px;font-size:10px;color:var(--muted);padding:18px 10px;border-bottom:1px solid var(--border)}.online i,.preview-badge i{width:6px;height:6px;border-radius:50%;background:#769860;display:inline-block}.profile{display:flex;align-items:center;gap:10px;padding:20px 5px 0;font-size:11px}.profile small{display:block;color:var(--muted);font-size:10px}.profile>span{margin-left:auto;color:var(--muted)}.avatar{width:35px;height:35px;border-radius:50%;display:grid;place-items:center;background:#e9dfcb;color:#796e55;font-size:11px;font-weight:600}.app-main{min-width:0;flex:1}.topbar{height:76px;border-bottom:1px solid var(--border);padding:0 42px;display:flex;align-items:center;justify-content:space-between;background:#fbfcf8}.breadcrumb{font-size:11px;color:#8b958a}.breadcrumb span{margin:0 12px;color:#bbc1b5}.breadcrumb b{font-weight:500;color:#52634f}.preview-badge{display:flex;align-items:center;gap:7px;font-size:10px;color:#75836d;background:#edf2e7;border:1px solid #e0e7d7;border-radius:20px;padding:5px 10px}.cb main{padding:23px 42px 0;max-width:1560px;margin:auto}.demo-note{font-size:10px;color:#8b917e;margin-bottom:28px}.page-title{display:flex;align-items:center;justify-content:space-between;gap:20px;margin:0 0 29px}.eyebrow{font-size:9px;letter-spacing:1.6px;font-weight:650;color:#84916f;margin-bottom:10px}.page-title p,.title-block p{font-size:12px;margin-top:9px}.title-block{margin-bottom:28px}.page-title .title-block{margin:0}.primary,.secondary,.light-btn{border:0;border-radius:6px;padding:11px 17px;font-size:11px!important;font-weight:600;white-space:nowrap}.primary{background:var(--green);color:#fff;box-shadow:0 2px 3px #20432a0c}.secondary{background:#fff;border:1px solid #dce3d5;color:#4a604b}.light-btn{background:#eef1dd;color:#2c4b38;margin-top:25px}.light-btn span{margin-left:20px}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-bottom:25px}.metric{border:1px solid var(--border);background:#fff;border-radius:10px;padding:20px 23px}.metric>div{display:flex;justify-content:space-between;align-items:center}.metric>div>span{font-size:9px;color:#7e8a7a;font-weight:600;letter-spacing:1px}.metric i{font-size:16px;font-style:normal;color:#8f9e7b}.metric strong{display:block;font-size:27px;font-weight:550;letter-spacing:-1px;margin:12px 0 7px;overflow-wrap:anywhere}.metric small{color:#96a08f;font-size:10px}.hero{border-radius:12px;background:#214e40;min-height:285px;display:flex;position:relative;overflow:hidden}.hero-content{position:relative;z-index:1;padding:32px 36px;flex:1}.pill{font-size:8px;letter-spacing:1.3px;border:1px solid #71866a;border-radius:20px;padding:5px 9px;color:#d0d9b4}.hero h2{font-size:30px;font-weight:500;color:#f4f5e7;letter-spacing:-.9px;margin:19px 0 12px;line-height:1.3}.hero p{font-size:11px;color:#adbdac;max-width:345px;line-height:1.8}.hero-art{width:34%;position:relative;overflow:hidden;background:radial-gradient(ellipse at 70% 50%,#53775755,transparent 75%)}.grid-floor{position:absolute;width:400px;height:400px;right:-120px;top:0;background-image:linear-gradient(#8fa77c15 1px,transparent 1px),linear-gradient(90deg,#8fa77c15 1px,transparent 1px);background-size:30px 30px;transform:rotate(-25deg) skew(20deg)}.building{position:absolute;border:1px solid #a6bb8b66;transform:skewY(-20deg);background:linear-gradient(120deg,#76937477,#40684922);box-shadow:25px 12px 0 #183f32}.building:after{content:"";position:absolute;inset:10px;background-image:linear-gradient(#b6cba840 1px,transparent 1px),linear-gradient(90deg,#b6cba840 1px,transparent 1px);background-size:15px 23px}.b1{height:130px;width:75px;bottom:50px;left:20px}.b2{height:205px;width:90px;bottom:60px;left:110px}.b3{height:110px;width:60px;bottom:30px;left:210px}.floating-tag{position:absolute;bottom:36px;right:30px;padding:10px 15px;background:#f3f5e7e8;backdrop-filter:blur(8px);font-size:10px;border-radius:6px;box-shadow:0 8px 20px #08281e33;transform:rotate(-5deg)}.floating-tag span{background:#e2ead4;padding:2px 5px;margin-right:7px;color:var(--green);border-radius:50%}.section-heading{display:flex;align-items:center;justify-content:space-between;margin:29px 0 16px}.section-heading h2{font-size:17px}.text-btn{background:none;border:0;color:#4e6a4b;font-size:11px!important;padding:5px 0;font-weight:600}.muted{color:var(--muted);font-size:10px}.project-card{display:flex;gap:22px;align-items:center;padding:23px;border:1px solid var(--border);border-radius:10px;background:#fff}.project-visual{width:86px;height:86px;background:#e8ecdf;border-radius:8px;position:relative;overflow:hidden;flex-shrink:0;display:grid;place-items:center}.project-visual>span{position:relative;z-index:1;color:#607457;font-size:24px;font-weight:500;letter-spacing:-1px}.visual-lines{position:absolute;width:100%;height:100%;background:repeating-linear-gradient(30deg,transparent 0px,transparent 12px,#c3ceba55 12px,#c3ceba55 13px)}.project-details{flex:1}.project-title{display:flex;align-items:center;gap:12px}.tag{font-size:9px;display:inline-block;line-height:1.5;border-radius:4px;padding:3px 7px;background:#eff2e9;color:#7e8a6b;white-space:nowrap;font-weight:500;letter-spacing:0}.draft{background:#fbf3dc;color:#a38b42}.project-details p{font-size:11px;margin:6px 0 15px}.project-details p span{margin:0 8px}.project-meta{display:flex;gap:22px;font-size:10px;color:#8d9786}.project-amount{text-align:right}.project-amount small{font-size:8px;color:#95a089;letter-spacing:1px}.project-amount strong{display:block;font-size:21px;letter-spacing:-.7px;margin:3px 0 7px;font-weight:600}.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.steps article{background:#f0f3e9;border-radius:9px;padding:20px 22px}.steps article>span{color:#99aa83;font-size:12px;display:block;margin-bottom:13px}.steps h3{font-size:13px;margin-bottom:6px}.steps p{font-size:11px;max-width:220px;line-height:1.8}.cb footer{margin-top:40px;padding:22px 0;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#87917c}.cb footer>span:first-child{font-weight:600}.cb footer .muted{font-weight:400;margin-left:12px}.empty-hint{border:1px dashed #d5ddcb;padding:40px;text-align:center;margin-top:24px;border-radius:12px}.empty-hint>span{font-size:25px;color:#a5b295}.empty-hint h3{margin:12px 0}.empty-hint p{margin-bottom:20px;font-size:12px}.search-bar{display:flex;align-items:center;gap:10px;border:1px solid var(--border);border-radius:8px;background:white;padding:10px 16px;margin-bottom:24px}.search-bar>span:first-child{font-size:24px;color:#8a987d}.search-bar input{border:0;background:none;flex:1;outline:none;min-width:50px}.activity-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.activity-card{padding:22px;border:1px solid var(--border);border-radius:10px;background:white;display:flex;flex-direction:column}.activity-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px}.resource-icon{padding:5px 11px;background:#eff3e9;color:#789268;font-size:22px;border-radius:6px}.activity-card>small{font-size:9px;color:#9aA58b}.activity-card h3{margin:6px 0;min-height:50px;font-size:14px}.activity-price{margin:14px 0 22px}.activity-price b{font-size:20px;font-weight:550}.activity-price small{margin-left:8px;color:#8b9780}.activity-card button{margin-top:auto}.panel{background:#fff;border:1px solid var(--border);border-radius:10px;overflow:hidden}.table-scroll{overflow-x:auto}.cb table{border-collapse:collapse;width:100%;font-size:11px;white-space:nowrap}.cb th{text-align:left;font-size:8px;font-weight:600;letter-spacing:1px;padding:14px 18px;background:#f7f8f3;color:#95a084}.cb td{padding:18px;border-bottom:1px solid #eff1ea;color:#64715b}.cb td b{font-weight:500;color:#3d503a}.info-note{font-size:11px;color:#8b977c;padding:20px;line-height:1.7}.panel-heading{padding:22px 24px;display:flex;justify-content:space-between;align-items:center}.panel-heading h2{font-size:16px}.panel-heading p{font-size:10px;margin-top:4px}.budget-layout{display:grid;grid-template-columns:minmax(0,1fr) 285px;gap:22px;align-items:start}.budget-table td:first-child{white-space:normal;min-width:190px;max-width:300px}.item-number{color:#adb6a0;font-size:9px;margin-right:10px;display:inline-block}.quantity{width:66px!important;padding:7px!important;font-size:11px!important;text-align:center}.cb input,.cb select{border:1px solid #dfe5d5;border-radius:5px;padding:10px;background:#fff;color:#42533a;max-width:100%}.cb input:focus,.cb select:focus{outline:2px solid #a3b58b;outline-offset:1px}.remove{border:0;background:none;color:#a7b099;font-size:18px!important;padding:0}.table-footer{display:flex;justify-content:space-between;font-size:9px;color:#99a38b;padding:16px 22px}.adjustment-panel{margin-top:22px;padding:22px 24px}.adjustment-panel h2{font-size:16px}.adjustment-panel p{font-size:11px;margin-top:5px}.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:20px;margin-top:20px}.cb label{font-size:10px;font-weight:500;color:#728064;display:flex;flex-direction:column;gap:8px}.input-suffix{position:relative}.input-suffix input{width:100%}.input-suffix span{position:absolute;right:14px;top:10px;color:#9aa489}.toggle-label{position:relative;cursor:pointer}.toggle-label input{position:absolute;opacity:0;width:40px;height:24px;bottom:0}.toggle{width:36px;height:21px;background:#dbe1d2;border-radius:20px;display:block;position:relative}.toggle i{position:absolute;background:#fff;left:3px;top:3px;width:15px;height:15px;border-radius:50%;transition:left .15s}.toggle-label input:checked+.toggle{background:var(--green)}.toggle-label input:checked+.toggle i{left:18px}.toggle-label input:focus-visible+.toggle{outline:2px solid #a3b58b;outline-offset:3px}.compact{padding:16px 0 0;font-size:10px}.summary-panel{background:#eef2e7;border:1px solid #e2e8d7;border-radius:10px;padding:24px}.summary-panel .eyebrow{font-size:8px;letter-spacing:1.2px}.summary-panel h2{font-size:18px;margin-bottom:23px}.summary-panel select{width:100%;font-size:11px}.currency-note{display:block;font-size:9px!important;line-height:1.6;color:#95a083;margin:10px 0 22px}.summary-row{display:flex;justify-content:space-between;font-size:10px;margin:15px 0;gap:12px;color:#7c896d}.summary-row b{font-weight:500;color:#465b3e;white-space:nowrap}.summary-total{border-top:1px solid #d7dfca;margin-top:22px;padding-top:22px}.summary-total>span{font-size:8px;letter-spacing:1px;color:#7e8b6c}.summary-total strong{display:block;font-size:29px;font-weight:550;letter-spacing:-1px;color:#2c4d32;margin-top:6px;overflow-wrap:anywhere}.summary-total small{font-size:10px;color:#95a082}.summary-tip{display:flex;gap:10px;border-top:1px solid #d7dfca;padding-top:18px;margin:20px 0}.summary-tip>span{font-size:22px;color:#91a477}.summary-tip p{font-size:10px;line-height:1.8;color:#81916e}.full{width:100%}.private-note{display:block;text-align:center;font-size:9px!important;color:#92a080;margin-top:13px}.actions{display:flex;gap:10px}.separator{margin:0 7px;color:#b1baa6}.cb h1 .tag{vertical-align:middle;font-size:10px;margin-left:10px}.add-picker{padding:0 24px 20px}.add-picker select{width:100%}.notice{padding:12px 18px;background:#f1eacf;color:#7f713e;border:1px solid #e6dfba;border-radius:6px;display:flex;justify-content:space-between;font-size:11px;margin-bottom:20px}.notice button{border:0;background:none;color:inherit;font-size:18px!important}.activity-form{padding:24px;margin-bottom:24px}.activity-form small{display:block;color:#899878;margin:15px 0}.menu-toggle{display:none;border:0;background:none;font-size:20px!important;color:var(--green);margin-right:12px}@media(min-width:1500px){.cb main{padding:35px 60px 0}.hero-art{width:40%}.hero-content{padding:40px}.hero h2{font-size:36px}.hero{min-height:320px}}@media(max-width:1150px){.sidebar{width:215px;padding:25px 13px}.cb main{padding:22px 25px 0}.topbar{padding:0 25px}.budget-layout{grid-template-columns:1fr}.summary-panel{max-width:none}.activity-grid{grid-template-columns:repeat(2,1fr)}.hero-art{width:28%}.project-title{align-items:flex-start;flex-direction:column;gap:5px}.metric{padding:17px}.metric strong{font-size:23px}.actions{flex-wrap:wrap}.page-title{align-items:flex-start}.hero h2{font-size:27px}}@media(max-width:780px){.cb{display:block}.sidebar{display:none}.sidebar.open{display:flex;width:100%;position:relative;height:auto}.sidebar.open .sidebar-bottom{display:none}.sidebar.open .workspace{margin:16px 0}.sidebar.open nav{grid-template-columns:1fr 1fr}.app-main{width:100%}.menu-toggle{display:inline-block}.topbar{height:60px;padding:0 18px}.preview-badge{font-size:8px;padding:4px 7px}.breadcrumb{font-size:9px}.breadcrumb span{margin:0 6px}.cb main{padding:18px 18px 0}.demo-note{font-size:9px;margin-bottom:22px}.page-title{display:block}.page-title>.primary,.page-title>.actions{margin-top:18px}.stats{gap:10px;grid-template-columns:1fr}.metric{padding:15px 18px;display:grid;grid-template-columns:1fr 1fr;align-items:center}.metric>div{display:block}.metric i{display:none}.metric strong{text-align:right;font-size:24px;margin:0}.metric small{grid-column:1/-1;margin-top:5px}.hero-content{padding:25px}.hero h2{font-size:25px}.hero-art{display:none}.hero{min-height:0}.hero p{max-width:100%}.hero h2 br{display:none}.project-card{padding:18px;gap:15px;flex-wrap:wrap}.project-visual{width:65px;height:65px}.project-title{flex-direction:row;align-items:center;flex-wrap:wrap}.project-title h3{font-size:14px}.project-details p{font-size:10px;margin:5px 0 10px}.project-meta{font-size:9px;gap:12px}.project-amount{width:100%;border-top:1px solid var(--border);padding-top:14px;text-align:left;display:grid;grid-template-columns:1fr 1fr;align-items:center}.project-amount small{grid-column:1}.project-amount strong{grid-column:1;font-size:20px}.project-amount button{grid-column:2;grid-row:1/3;text-align:right}.steps{grid-template-columns:1fr;gap:12px}.steps article{padding:18px;display:grid;grid-template-columns:30px 1fr}.steps article>span{grid-row:1/3;margin:0}.steps p{max-width:none}.section-heading .muted{display:none}.activity-grid{grid-template-columns:1fr}.activity-card h3{min-height:0}.cb footer{display:block;font-size:9px}.cb footer>span{display:block;margin:6px 0}.cb footer .muted{font-size:9px}.form-grid{grid-template-columns:1fr 1fr}.summary-panel{padding:22px}.table-footer{font-size:8px;gap:15px}.panel-heading{padding:18px}.cb th,.cb td{padding:12px}.cb .budget-table td:first-child{min-width:160px}.search-bar>.muted{display:none}.actions{display:flex}.actions button{flex:1;padding:11px 12px}.empty-hint{padding:25px}.budget-layout{gap:16px}.summary-total strong{font-size:31px}.section-heading{margin-top:25px}.cb .title-block p{font-size:11px}}@media(prefers-reduced-motion:reduce){.cb *{transition:none!important}}
`;
