"""Same food written with different units or wrappers must parse to the same identity."""
import sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tools'))
from food_parser import atomic
from catalog import parse_meal
from kfc_description import recipe
from kfc_menu import IDENTITIES

def intro(text,price=0,details=None):
    return recipe(dict(Intro=text,Original_Price=price,Details=details or []),dict(sourceMetadata=dict(orderTypes=[2])))[0]

class UnitVariants(unittest.TestCase):
    def test_tart_boxes_are_six_tarts_however_written(self):
        for name in ['1盒原味蛋撻','一盒原味蛋撻','原味蛋撻禮盒','1盒原味蛋撻禮盒(6入)','原味蛋撻禮盒(6入)']:
            self.assertEqual(atomic(name)[0],{'tart':6},name)
        self.assertEqual(atomic('2盒原味蛋撻禮盒(12入)')[0],{'tart':12})
        self.assertEqual(atomic('原味蛋撻')[0],{'tart':1})
        with self.assertRaises(ValueError):atomic('1盒原味蛋撻禮盒(8入)')
        self.assertEqual(IDENTITIES['原味蛋撻禮盒優惠'],{'tart':6})

    def test_spelling_and_pack_variants_share_one_identity(self):
        for name,expected in [('咔拉脆雞',{'chicken':1}),('?啦脆雞',{'chicken':1}),('5塊炸雞(桶)',{'chicken':5}),('青花香麻脆雞',{'chicken':1}),
            ('上校雞塊分享盒(20塊)',{'nuggets':20}),('20塊上校雞塊分享盒',{'nuggets':20}),('8條爆脆無骨雞腿霸',{'bonelessChicken':8}),('無骨雞腿霸',{'bonelessChicken':1}),
            ('橢圓薯餅',{'hashBrown':1}),('香酥薯條(大)',{'friesLarge':1}),('1,25L可樂乙瓶',{'bottle1250':1}),('冰經典冰奶茶',{'drinkMedium':1}),
            ('冰無糖綠茶',{'teaCup':1}),('HOT海陸小拼盤',{'phSeaSmall':1}),('半熟起司塔禮盒(6入)',{'warmCheeseGift':1}),('奶油燻雞燉飯',{'risotto':1}),
            ('9吋松露起司丁鬆厚比薩(奶素) *免費升級芝心餅皮',{'pizza9':1}),('鬆厚小比薩',{'pizza9':1})]:
            self.assertEqual(atomic(name)[0],expected,name)

    def test_slogan_after_a_product_is_ignored_but_food_is_never_dropped(self):
        self.assertEqual(atomic('黃金雞軟骨(小) 2026 秋日野餐 尺生必點')[0],{'chickenCartilageSmall':1})
        # "再送4塊烤雞" and "× 5／1.25L 可樂" are more food or a choice: stay unresolved.
        for name in ['火辣辣芝心腸 章魚燒56折再送4塊烤雞','麻糬QQ球 × 5／1.25L 可樂']:
            self.assertTrue(all(k.startswith('food_') for k in atomic(name)[0]),name)
        with self.assertRaises(ValueError):parse_meal('2個9吋彩蔬鮮菇鬆厚比薩(限NT$410(含)以下口味) 1份薯金幣(小) 2選1: 1瓶580ml原萃綠茶 或 5顆巧克力QQ球','PH')

    def test_official_kfc_wrappers_do_not_hide_the_recipe(self):
        cases=[
         ('5塊雞(桶)+1盒原味蛋撻+1.25L可樂乙瓶NT$425元(原價NT$694元)',42500,{'chicken':5,'tart':6,'bottle1250':1}),
         ('16323-foodpanda午茶\t1塊咔啦脆雞+1份薯餅+1杯冰無糖綠茶(小)=NT$78(原價$144)',7800,{'chicken':1,'hashBrown':1,'drinkSmall':1}),
         ('(全天候供應)1個原味脆雞堡(小)+2份薯餅=NT$77元(原價NT$136元)',7700,{'burgerSmall':1,'hashBrown':2}),
         ('(外送服務費39元)外送/外帶 5塊咔啦脆雞(桶)+8條爆脆無骨雞腿霸+2盒原味蛋撻(12入)+上校雞塊分享盒(20塊)+1.25L可樂乙瓶=NT$899元(最高價值$1767元)',89900,{'chicken':5,'bonelessChicken':8,'tart':12,'nuggets':20,'bottle1250':1}),
         ('分享拼盤(上校雞塊8塊x1+薯條(大)x3+雙色轉轉QQ球x1)+1盒原味蛋撻(6入)=NT$399(原價NT$655)',39900,{'nuggets':8,'friesLarge':3,'qqPack':1,'tart':6}),
         ('5塊雞(桶)+1盒原味蛋撻禮盒(6入)+點心盒B(1份香酥脆薯(小)+雙色轉轉QQ球)+2杯冰無糖綠茶(中)=NT$509(原價NT$825)',50900,{'chicken':5,'tart':6,'friesSmall':1,'qqPack':1,'drinkMedium':2}),
         ('買1盒原味蛋撻禮盒=NT$265元(原價NT$294) 送8塊上校雞塊+1瓶蘋果汁{省$138)',26500,{'tart':6,'nuggets':8,'appleJuiceBottle':1}),
         ('單點買1盒原味蛋撻禮盒(6入)=開運價288元  送財運連連獨享餐:2塊咔啦脆雞+1杯立頓檸檬風味紅茶(小)(現省NT$175元)',28800,{'tart':6,'chicken':2,'drinkSmall':1}),
         ('買1盒原味蛋撻禮盒(6入)=$199元+6元即享100%蘋果汁 此套餐合計205元',20500,{'tart':6,'appleJuiceBottle':1}),
         ('2草苺起司冰淇淋大福+1杯冰無糖綠茶(小)=NT$94(原價NT$143)',9400,{'daifuku':2,'drinkSmall':1}),
         ('1份香草紙包雞+1條爆脆無骨雞腿霸+1杯冰無糖綠茶(中))=NT$155(原價$235)',15500,{'paperChicken':1,'bonelessChicken':1,'drinkMedium':1}),
        ]
        for text,price,items in cases:
            variants=intro(text)
            self.assertEqual(len(variants),1,text);self.assertEqual(variants[0]['priceMinor'],price,text);self.assertEqual(variants[0]['items'],items,text)

    def test_drink_choice_lists(self):
        v=intro('飲料5選2:1杯冰奶茶或1杯百事可樂(中)或1杯七喜(中)或1杯立頓檸檬風味紅茶(中)或1杯冰無糖綠茶(中)=$38')
        self.assertEqual(len(v),10);self.assertTrue(all(x['items']=={'drinkMedium':2} and x['priceMinor']==3800 for x in v))
        # "5選1" followed by six drinks: the listed drinks are the choice.
        v=intro('1塊咔啦脆雞+1份薯餅+(5選1):1杯玉米濃湯(小)或經典冰奶茶或可樂(中)或無糖綠茶(中)或冰檸檬紅茶(中)或無糖紅茶(中)=NT$97元(原價NT$151元)')
        self.assertEqual(len(v),6);self.assertEqual(sum('soupSmall' in x['items'] for x in v),1)
        with self.assertRaises(ValueError):intro('1塊咔啦脆雞+(5選1):可樂(中)或七喜(中)=NT$97元')
        with self.assertRaises(ValueError):intro('買1盒原味蛋撻禮盒(6入)=$199元+6元即享100%蘋果汁 此套餐合計209元')

    def test_pizza_hut_sets_and_notes(self):
        configs,_=parse_meal('【父親節】9 吋披薩 × 2（限定 410 元(含)以下口味）+ 副食 3 選 1（BBQ 烤雞 3 腿 3 翅（翅腿／二節翅）／厚燒醬烤腿排 × 4／德國芝心腸 × 6）','PH')
        self.assertEqual([c['items'] for c in configs],[{'pizza9':2,'bbqChickenSet':1},{'pizza9':2,'roast':4},{'pizza9':2,'germanSausage':6}])
        configs,_=parse_meal('【和泰產險】9 吋披薩 × 1（限定 410 元(含)以下口味）+ 6 吋軟歐半半披薩 × 1（和風章魚燒 + 鐵板雙牛）+ HOT海陸小拼盤 × 1','PH')
        self.assertEqual(configs[0]['items'],{'pizza9':1,'pizza6':1,'phSeaSmall':1})
        configs,_=parse_meal('1份HOT海陸大拼盤+1個鬆厚小比薩(限NT$410(含)以下口味) 萬聖派對 不吃比薩? 就搗蛋!','PH')
        self.assertEqual(configs[0]['items'],{'phSeaLarge':1,'pizza9':1})

if __name__=='__main__':unittest.main()
