export const venues={
 forbidden:['https://ticket.dpm.org.cn/','Official tickets','08:30–17:00 · ¥60','08:30–16:30 · ¥40','Treasure and Clock galleries cost ¥10 each. Usually closed Mondays.'],
 national:['https://www.chnmuseum.cn/cg/','Official reservations','09:00–17:00 · Free',null,'Reserve with your ID. Last entry 16:00. Usually closed Mondays.'],
 crafts:['https://www.gmfyg.org.cn/service/nav','Official visitor guide','09:00–17:00 · Free',null,'Last entry 16:00. Usually closed Mondays.'],
 architecture:['https://www.bjxntgjg.cn/','Official ticket information','09:00–16:30 · ¥15',null,'Ticket sales window. Closed Mondays unless announced otherwise.'],
 temple:['https://english.beijing.gov.cn/specials/strollthroughbeijing/ajourneyalongthecentralaxis/202611/t20261109_4938467.html','Official park hours','06:00–22:00 · ¥15 park · ¥34 combined','06:30–22:00 · ¥10 park · ¥28 combined','Last park entry 21:00. Main monuments usually close Mondays.'],
 summer:['https://english.beijing.gov.cn/specials/strollthroughbeijing/imperialgardens/202611/t20261109_4938611.html','Official park hours','06:00–20:00 · ¥30 park · ¥60 combined','06:30–19:00 · ¥20 park · ¥50 combined','Some interior sites close Mondays.'],
 yonghe:['https://www.yonghegong.cn/2021-03/13/content_77298987.htm','Official ticket information','09:00–17:00 · ¥25','09:00–16:30 · ¥25','Check special opening days before visiting.'],
 '798':['https://www.798artdistrict.com.cn/guide?shop_id=200','District visitor guide','Free district access',null,'Galleries set their own fees and hours, often 10:00–18:00 or 11:00–19:00. Check each exhibition.']
};
export const menus=Object.fromEntries([
 ['yinsan','尹三豆汁','天坛店','Temple of Heaven','Douzhi · sesame flatbread'],
 ['quanjude','全聚德','前门店','Qianmen','Roast duck · mustard duck feet'],
 ['siji','四季民福','故宫店','Forbidden City','Crisp roast duck · honey-glazed shrimp'],
 ['jubaoyuan','聚宝源','牛街','Niujie','Hand-cut lamb · sesame flatbread'],
 ['laocheng','老诚一锅','天通苑','Tiantongyuan','Lamb spine hotpot · sesame flatbread'],
 ['daoxiangcun','稻香村','灯市口','Dengshikou','Ox-tongue pastry · egg yolk puff'],
 ['ziguangyuan','紫光园','西四店','Xisi','Milk skin yogurt · kung pao chicken'],
 ['nicha','尼岔','','Yangmeizhu Xiejie','Green pepper fish · smoked bamboo shoots with cured pork']
].map(([id,...row],i)=>[id,[...row,["https://gs.ctrip.com/html5/you/foods/beijing1/4961640.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/4927584.html","https://gs.ctrip.com/webapp/gourmet/food/fooddetail/1/12137271.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/4937256.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/4978237.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/4941215.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/120823393.html","https://gs.ctrip.com/html5/you/foods/fooddetail/1/78831403.html"][i]]]));
export const parkFees={temple:'https://gygl.beijing.gov.cn/mlgy/mlgy_lsmy/201911/t20191129_733103.html',summer:'https://gygl.beijing.gov.cn/mlgy/mlgy_lsmy/201911/t20191129_732237.html'};
export const cityHours={"798":"https://english.beijing.gov.cn/travellinginbeijing/attractions/202603/t20260323_4563864.html","architecture":"https://www.beijing.gov.cn/fwcj/calendar/bwgzl/6623ee5f81e5641581784f4f.html","yonghe":"https://japanese.beijing.gov.cn/specials/strollthroughbeijing/templesandancientpagodas/202611/t20261103_4930401.html"};
export const cityNews='https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/';
Object.assign(menus,{"xisi":["二友居西四包子铺","西四北大街","Xisi","Pork and scallion buns · beef pancakes","https://www.visitbeijing.com.cn/article/4MtQyH9mSPP","Visit Beijing"],"nenniu":["嫩牛家","林奥店","Linao","Fresh beef · satay sauce","https://www.visitbeijing.com.cn/article/4PqZetfBk0m","Visit Beijing"],"longyizui":["龙一醉","万泉庄路","Wanquanzhuang","Mala crayfish · grilled fish · pork skewers","https://ranks.amap.com/ranking/%E5%B0%8F%E9%BE%99%E8%99%BE%E5%BA%97/%E6%B5%B7%E6%B7%80%E5%8C%BA/%E5%AE%B6%E5%BA%AD","Amap"],"tea":["裕莲茶楼","北京国贸商城店","China World Mall","Caramel croissant egg tart","https://m.dianping.com/shop/554798143?msource=applemaps","Dianping"],"tanghulu":["和禄德冰糖葫芦","东四北大街","Helude · Dongsi","Candied hawthorn","https://gs.ctrip.com/html5/you/foods/fooddetail/1/15932925.html","Ctrip"]});
