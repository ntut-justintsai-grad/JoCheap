const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../src/engine'),P=require('../src/planner'),Intent=require('../src/intent'),demo=require('../data/demo.json');
// One food sold by the piece in one place and by the pack in another must be
// found whichever unit the coupon uses, and every coupon main must be selectable.
function food(code,items,price,brand='KFC'){const o=structuredClone(demo.offers[0]);return {...o,id:code,code,brand,variants:[{id:'base',items,priceMinor:price,channels:['takeaway']}],limits:{},eligibility:{},ordering:{}};}
const req={people:4,budgetMinor:null,brands:['KFC','PH'],cross:true,channel:'takeaway',orderMethod:'auto',at:'2026-10-16T13:00:00+08:00',maxOrders:3,estimate:true,allowExtras:true};
const catalog={shrimpPieces:{name:'黃金超蝦塊',unit:'塊'},shrimpPack:{name:'黃金超蝦塊（份）',unit:'份'},germanSausagePack:{name:'德國芝心腸（單點份）',unit:'份'},cheesePork:{name:'起司三重奏豬肉條（份）',unit:'份'},cheesePorkStick:{name:'起司三重奏豬肉條',unit:'條'},coldCheeseTart:{name:'冰藏起司塔',unit:'顆'},coldCheeseGift:{name:'冰藏起司塔禮盒（盒）',unit:'盒'},warmCheeseTart:{name:'半熟起司塔',unit:'顆'},warmCheeseGift:{name:'半熟起司塔禮盒（盒）',unit:'盒'},creamChickenRice:{name:'蒜香白醬脆雞飯',unit:'份'},pepperChickenRice:{name:'青花椒醬脆雞飯',unit:'份'},koreanChickenRice:{name:'韓式脆雞起司飯',unit:'份'},flatzzPersonal:{name:'Flatzz 手工個人薄披薩',unit:'個'},phSeaSmall:{name:'海陸小拼盤',unit:'份'},shrimpBalls:{name:'愛心蝦球',unit:'顆'},cheesePuff:{name:'起司濃心酥',unit:'份'},tartIceCream:{name:'冰心蛋撻風味冰淇淋',unit:'顆'}};
const dataset=offers=>({...demo,offers,foodCatalog:catalog});
F.extendItems(dataset([]));

test('piece and pack units of one food are equivalent, in both directions',()=>{
 assert.equal(P.snackQuantity('snackShrimp',{shrimpPieces:3}),1);
 assert.equal(P.snackQuantity('snackShrimp',{shrimpPieces:3,shrimpPack:1}),2);
 assert.equal(P.snackQuantity('snackGermanSausage',{germanSausage:6}),2);
 assert.equal(P.snackQuantity('snackGermanSausage',{germanSausagePack:1}),2);
 assert.equal(P.snackQuantity('snackCheesePork',{cheesePorkStick:4,cheesePork:1}),2);
 assert.equal(P.snackQuantity('snackColdTart',{coldCheeseTart:2,coldCheeseGift:1}),8);
 assert.deepEqual(P.normalizeSnacks(['shrimpPieces','shrimpPack','coldCheeseGift','germanSausage']),['snackShrimp','snackColdTart','snackGermanSausage']);
 const data=dataset([food('pieces',{shrimpPieces:3},5900),food('pack',{shrimpPack:1,drinkSmall:1},5400)]);
 const x=F.solve(data,{...req,demand:{snackShrimp:2}}).plans[0];
 assert(x);assert.equal(x.totalCost,10800);assert.deepEqual(F.planContents(x),{shrimpPack:2,drinkSmall:2});
 const only=F.solve(dataset([food('pieces',{shrimpPieces:3},5900)]),{...req,demand:{snackShrimp:2}}).plans[0];
 assert(only);assert.deepEqual(F.planContents(only),{shrimpPieces:6});
});
test('a gift box satisfies a request counted in single tarts',()=>{
 const data=dataset([food('one',{coldCheeseTart:1},5900,'PH'),food('box',{coldCheeseGift:1},31900,'PH')]);
 const six=F.solve(data,{...req,maxOrders:6,demand:{snackColdTart:6}}).plans[0];
 assert(six);assert.equal(six.totalCost,31900);assert.deepEqual(F.planContents(six),{coldCheeseGift:1});
 const two=F.solve(data,{...req,maxOrders:6,demand:{snackColdTart:2}}).plans[0];
 assert.equal(two.totalCost,11800);assert.deepEqual(F.planContents(two),{coldCheeseTart:2});
});
test('rice bowls, personal pizzas and risotto are selectable mains',()=>{
 const data=dataset([food('cream',{creamChickenRice:1,drinkSmall:1},15500),food('pepper',{pepperChickenRice:1},14900),food('six',{pizza6:2},13200,'PH'),food('flatzz',{flatzzPersonal:1},9900,'PH'),food('risotto',{pizza9:1,risotto:1},29800,'PH')]);
 const menu=P.planningContext(data,{...req,demand:{}});
 for(const id of ['rice','personalPizza','risotto'])assert(menu.mains.includes(id),id);
 for(const id of ['riceBowl','pizzaPersonal','risotto'])assert(menu.items.includes(id),id);
 const built=P.buildSimple({people:4,mains:['rice','personalPizza'],richness:'none',drinks:false});
 assert.deepEqual(built.demand,{riceBowl:2,pizzaPersonal:2});
 const x=F.solve(data,{...req,maxOrders:4,demand:built.demand}).plans[0];
 assert(x);assert.equal(x.totalCost,14900*2+13200);assert.deepEqual(F.planContents(x),{pepperChickenRice:2,pizza6:2});
 assert.equal(F.solve(dataset([food('side',{chickenRice:1},3900)]),{...req,demand:{riceBowl:1}}).plans.length,0,'a side of rice is not a rice-bowl main');
 assert(!F.physicalIds.includes('riceBowl'));assert(!F.physicalIds.includes('pizzaPersonal'));assert(F.physicalIds.includes('risotto'));
});
test('platters are one choice per brand, bought once and not converted into portions',()=>{
 const data=dataset([food('platter',{seafoodPlatter:1},18200),food('ph',{phSeaSmall:1,pizza9:1},42500,'PH'),food('tart',{tart:2},9000)]);
 const menu=P.planningContext(data,{...req,demand:{}});
 assert(menu.snacks.includes('snackKfcPlatter'));assert(menu.snacks.includes('snackPhPlatter'));assert(!menu.snacks.includes('seafoodPlatter'));assert(!menu.snacks.includes('phSeaSmall'));
 const only=P.buildSimple({people:6,mealMode:'snack',richness:'none',fixedSnacks:['snackKfcPlatter']});
 assert.deepEqual(only.demand,{snackKfcPlatter:1});assert.deepEqual(only.snackGoal,{minTypes:0,servings:0});
 const mixed=P.buildSimple({people:4,mealMode:'snack',richness:'none',fixedSnacks:['seafoodPlatter','tart']});
 assert.deepEqual(mixed.demand,{snackKfcPlatter:1,tart:2,snackPortions:2});assert.equal(mixed.snackGoal.minTypes,1);
 const x=F.solve(data,{...req,brands:['KFC'],cross:false,demand:mixed.demand,snackGoal:mixed.snackGoal}).plans[0];
 assert(x);assert.deepEqual(F.planContents(x),{seafoodPlatter:1,tart:2});
});
test('sides that coupons contain are offered as snack choices',()=>{
 const data=dataset([food('roast',{pizza9:1,roast:4},26900,'PH'),food('balls',{pizza9:1,shrimpBalls:1},29900,'PH'),food('puff',{pizza6:1,cheesePuff:1},12900,'PH'),food('bbq',{pizza9:2,bbqChickenSet:1},49900,'PH'),food('ice',{tartIceCream:1},4500)]);
 const menu=P.planningContext(data,{...req,demand:{}});
 for(const id of ['roast','shrimpBalls','cheesePuff','bbqChickenSet','tartIceCream'])assert(menu.snacks.includes(id),id);
 const built=P.buildSimple({people:4,mains:['pizza'],richness:'none',fixedSnacks:['roast'],drinks:false});
 assert.equal(built.demand.roast,4);
});
test('text and structured intent recognize the new mains',()=>{
 assert.deepEqual(P.interpret('4人想吃脆雞飯').patch.mains,['rice']);
 assert.deepEqual(P.interpret('3人 青花椒醬脆雞飯2份').patch.explicitDemand,{riceBowl:2});
 assert.deepEqual(P.interpret('2個人吃個人披薩和燉飯').patch.mains,['personalPizza','risotto']);
 assert.deepEqual(P.interpret('6人 炸雞 披薩').patch.mains,['pizza','chicken']);
 assert.deepEqual(P.interpret('3人，脆雞粥1份').patch.mains,['porridge']);
 const v=Intent.validate({patch:{mealMode:'meal',mains:['rice','personalPizza','risotto'],explicitDemand:[{item:'riceBowl',quantity:2}]},warnings:[]});
 assert.deepEqual(v.patch.mains,['rice','personalPizza','risotto']);assert.deepEqual(v.patch.explicitDemand,{riceBowl:2});
});
