const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const F=require('../src/engine.js'),production=require('./fixtures/production.cjs');
// data/offers.json is rewritten by every scheduled refresh. A test that reads it
// with fixed coupons, prices or dates passes today and fails after the next
// refresh, which is what stopped the weekly update from 2026-10-25 onwards.
test('tests read frozen fixtures, never the weekly-refreshed snapshot',()=>{
 const live=/data\/(offers(\.previous)?|crawl_report|quality_report|review_queue|source_records|kfc_descriptions|pizzahut_lookup|kfc_menu|pizzahut_menu)\.json/;
 for(const dir of [__dirname]){
  for(const name of fs.readdirSync(dir)){
   if(!/\.(cjs|py)$/.test(name)||name===path.basename(__filename))continue;
   const text=fs.readFileSync(path.join(dir,name),'utf8');
   assert(!live.test(text),name+' reads a file that the scheduled refresh rewrites; use tests/fixtures instead');
  }
 }
});
test('frozen production fixture keeps the paper-chicken bundles formerly asserted on live data',()=>{
 const now=Date.parse(production.generatedAt);
 for(const [code,chicken] of [['16725',2],['16726',4]]){
  const root=production.offers.find(o=>o.brand==='KFC'&&o.code===code);assert(root,'Missing '+code);
  const o=F.catalogOffer(root),v=F.catalogChoice(o,'paperChicken',now);assert(v,code+' has no paper chicken');
  assert.equal(v.total,30000);assert.equal(v.selected.items.paperChicken,1);assert.equal(v.selected.items.chicken,chicken);
  assert.equal(v.selected.optionGroups?.length||0,0);assert(o.sourceMetadata.officialMeal.intro.includes('香草紙包雞'));
 }
});
