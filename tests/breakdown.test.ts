import {test} from 'node:test';
import assert from 'node:assert/strict';
import Decimal from 'decimal.js';
import {calculateBudget} from '../src/lib/calculate.ts';
import {budgetBreakdown,costKeys} from '../src/lib/breakdown.ts';
import type {Version} from '../src/types/index.ts';
function version():Version{return {
 id:'v1',budget_id:'b1',number:1,status:'borrador',currency:'BOB',duration_days:10,markup:0,round_step:0,rules:[],
 items:[{id:'item-1',activity_id:'activity-1',description:'Actividad',unit:'m³',quantity:3,
 lines:[{resource_id:'resource-1',description:'Material',unit:'pza',category:'material',quantity:2,price:10,currency:'BOB',notes:''}],
 rules:[{id:'profit-1',name:'Utilidad',percentage:10,base:'directo',kind:'utilidad'}]}]
};}
function reconciles(v:Version){const d=budgetBreakdown(v),c=calculateBudget(v);const sum=costKeys.reduce((n,key)=>n.add(d.totals[key]),new Decimal(0));assert.ok(sum.eq(c.total),`${sum} = ${c.total}`);for(const r of d.rows)assert.ok(costKeys.reduce((n,key)=>n.add(r[key]),new Decimal(0)).eq(r.total));return d;}
test('separa directo y utilidad del caso manual 20 × 3 + 10%',()=>{
 const d=reconciles(version());assert.equal(d.totals.material.toString(),'60');assert.equal(d.totals.profit.toString(),'6');assert.equal(d.totals.total.toString(),'66');
});
test('mayoración y redondeo no se cuentan como utilidad',()=>{
 const v=version();v.markup=5;v.round_step=5;const d=reconciles(v);
 assert.equal(d.totals.total.toString(),'75');assert.equal(d.totals.profit.toString(),'6');assert.equal(d.totals.adjustment.toString(),'9');
});
test('incluye GG de APU y conceptos generales sin duplicar impuestos',()=>{
 const v=version();v.items[0].rules=[{id:'gg',name:'GG',percentage:15,base:'directo',kind:'costo'},{id:'u',name:'Utilidad',percentage:10,base:'acumulado',kind:'utilidad'}];
 v.rules=[{id:'general',name:'GG general',percentage:5,base:'directo',kind:'costo'},{id:'tax',name:'Impuesto de ejemplo',percentage:3,base:'acumulado',kind:'impuesto'}];
 const d=reconciles(v);assert.equal(d.totals.expenses.toString(),'12.795');assert.equal(d.totals.profit.toString(),'6.9');assert.equal(d.totals.taxes.toString(),'2.39085');assert.equal(d.totals.total.toString(),'82.08585');
 assert.equal(d.generalDetails.length,2);assert.equal(d.general.expenses.toString(),'3.795');
});
test('respeta bases explícitas por categoría y concepto anterior',()=>{
 const v=version();v.rules=[{id:'g',name:'Gasto',percentage:2,base:'seleccion',kind:'costo',basis:{categories:['material'],rule_ids:[]}},{id:'u',name:'Utilidad general',percentage:10,base:'seleccion',kind:'utilidad',basis:{categories:['material'],rule_ids:['g']}}];
 const d=reconciles(v);assert.equal(d.totals.expenses.toString(),'1.2');assert.equal(d.totals.profit.toString(),'12.12');assert.equal(d.totals.total.toString(),'73.32');
});
test('conserva la precisión interna con cantidades decimales',()=>{
 const v=version();v.items[0].quantity=.333;v.items[0].lines[0].price=10.123456;reconciles(v);
});
test('no modifica snapshots, reglas, IDs ni estado de versiones protegidas',()=>{
 const v=version();v.status='aprobado';const before=JSON.stringify(v);reconciles(v);assert.equal(JSON.stringify(v),before);
});
test('no inventa impuestos y permite presupuestos vacíos',()=>{
 const v=version();v.items=[];const d=reconciles(v);assert.ok(d.totals.total.isZero());assert.ok(d.totals.taxes.isZero());
});
test('conserva la validación de monedas del motor original',()=>{
 const v=version();v.items[0].lines[0].currency='USD';assert.throws(()=>budgetBreakdown(v),/USD/);
});
