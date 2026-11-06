import { budgetBreakdown, costKeys, costLabels } from "../lib/breakdown";
import { calculateBudget, money } from "../lib/calculate";
import type { Version } from "../types";

export function CostBreakdown({version, calculated}: {
  version: Version; calculated: ReturnType<typeof calculateBudget>;
}) {
  const data = budgetBreakdown(version, calculated);
  return <section className="card cost-breakdown">
    <h2>Desglose del presupuesto</h2>
    <p>Cada componente incluye cantidades de obra y los conceptos generales que correspondan.</p>
    <div className="breakdown-metrics">
      {costKeys.filter(key => !["taxes", "adjustment"].includes(key) || !data.totals[key].isZero()).map(key =>
        <article key={key}><small>{costLabels[key]}</small><strong>{money(data.totals[key], version.currency)}</strong></article>)}
    </div>
    <p className="mobile-table-hint">Deslizá la tabla para ver todos los componentes.</p>
    <div className="table-wrap" role="region" aria-label="Desglose por actividad" tabIndex={0}>
      <table><caption>Importes parciales en {version.currency}</caption><thead><tr>
        <th scope="col">Actividad</th>{costKeys.map(key => <th scope="col" key={key}>{costLabels[key]}</th>)}<th scope="col">Total</th>
      </tr></thead><tbody>
        {data.rows.map(row => <tr key={row.id}><th scope="row">{row.description}<small>{row.quantity} {row.unit}</small></th>
          {costKeys.map(key => <td key={key}>{money(row[key], version.currency)}</td>)}<td><b>{money(row.total, version.currency)}</b></td></tr>)}
        {!!data.generalDetails.length && <tr><th scope="row">Conceptos generales</th>
          {costKeys.map(key => <td key={key}>{money(data.general[key], version.currency)}</td>)}<td>{money(data.general.total, version.currency)}</td></tr>}
      </tbody><tfoot><tr><th scope="row">Total del presupuesto</th>{costKeys.map(key => <td key={key}>{money(data.totals[key], version.currency)}</td>)}<td>{money(data.totals.total, version.currency)}</td></tr></tfoot></table>
    </div>
    {!!data.generalDetails.length && <details><summary>Bases de los conceptos generales</summary>
      <ul>{data.generalDetails.map(rule => <li key={rule.id}>{rule.name}: {rule.percentage}% de {money(rule.base, version.currency)} = <b>{money(rule.amount, version.currency)}</b></li>)}</ul>
    </details>}
    <small>“Gastos y GG” agrupa las reglas de tipo gasto/costo, incluidas las de cada APU. Utilidad, impuestos y ajustes se muestran por separado. El cálculo conserva su precisión interna; la pantalla muestra dos decimales.</small>
  </section>;
}
