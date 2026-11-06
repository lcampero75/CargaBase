import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchCatalog} from '../src/lib/catalogSearch.ts';
const rows = [
 {id:'stable-1',code:'CIV-001',description:'Hormigón H21 para cimentación',unit:'m³',owner_id:'user'},
 {id:'stable-2',code:'CIV-002',description:'Acero de refuerzo colocado',unit:'kg',owner_id:null},
 {id:'stable-3',code:'CIV-003',description:'Mampostería de ladrillo',unit:'m²',owner_id:'user'},
];
test('ignora tildes, mayúsculas, puntuación y orden de palabras',()=>{
 for(const q of ['HORMIGON','cimentacion hormigon','  H21, hormigón  ']) assert.equal(searchCatalog(rows,q)[0]?.id,'stable-1',q);
});
test('encuentra códigos sin guiones y prioriza coincidencias exactas',()=>{
 assert.equal(searchCatalog(rows,'CIV001')[0]?.id,'stable-1');
 assert.equal(searchCatalog([...rows,{...rows[1],id:'other',code:'CIV-0020'}],'CIV002')[0]?.id,'stable-2');
});
test('admite sinónimos habituales de obra',()=>{
 assert.equal(searchCatalog(rows,'concreto')[0]?.id,'stable-1');
 assert.equal(searchCatalog(rows,'fierro')[0]?.id,'stable-2');
 assert.equal(searchCatalog(rows,'pared')[0]?.id,'stable-3');
});
test('tolera una omisión, sustitución o transposición; no corrige códigos numéricos',()=>{
 for(const q of ['hormign','hormigom','hormgion']) assert.equal(searchCatalog(rows,q)[0]?.id,'stable-1',q);
 assert.deepEqual(searchCatalog(rows,'CIV009'),[]);
});
test('requiere todas las palabras y devuelve un vacío útil',()=>{
 assert.deepEqual(searchCatalog(rows,'hormigon aluminio'),[]);
 assert.deepEqual(searchCatalog(rows,'zzzzzzz'),[]);
 assert.equal(searchCatalog(rows,'').length,3);
});
test('conserva IDs y objetos originales aunque se renombren descripciones',()=>{
 const renamed=rows.map(r=>r.id==='stable-1'?{...r,description:'Nombre nuevo'}:r);
 const result=searchCatalog(renamed,'CIV001');
 assert.equal(result[0].id,'stable-1');assert.equal(result[0],renamed[0]);
 assert.equal(rows[0].description,'Hormigón H21 para cimentación');
});
