import type {Point} from './geo'
export type Zone='outside'|'lobby'|'studio'|'concert'|'deck'
export type City='bantian'|'dubai'|'custom'
export type Spot={id:string;name:string;icon:string;at:Point;action:string;tip:string;badge?:string;range?:number;zone?:Zone;angle?:number}
export const sceneNames={outside:'双塔街区',lobby:'西座 · 迎宾厅',studio:'36F · 云上工作室',concert:'星河 · 小剧场',deck:'东座 · 观景台'}
export const items:Spot[]=[
 {id:'vista',name:'双塔全景',icon:'fly',at:[0,201.5],action:'升空看双塔',tip:'从街区南侧升空，看两座塔楼和艺术中心',range:6},
 {id:'arcade',name:'星光雨廊',icon:'bulb',at:[0,15.64],action:'切换灯光秀',tip:'站到铜色星盘上，抬头看玻璃穹顶，切换三套灯光',badge:'流光',range:6.21},
 {id:'court',name:'木棉水庭',icon:'bell',at:[65,118.7],action:'拨动风铃',tip:'走过水面上的桥，在弧形花廊下听一串风铃',badge:'木棉',range:5},
 {id:'cat',name:'棕榈大道',icon:'cat',at:[2.23,149.8],action:'摸摸阿饼',tip:'在棕榈道寻找戴蓝领结的小橘猫',badge:'猫爪印',range:5.1},
 {id:'plaza',name:'星空广场',icon:'spark',at:[0,80],action:'打开音乐喷泉',tip:'到广场中央，唤醒星星喷泉',badge:'水花',range:5},
 {id:'music',name:'文化艺术中心',icon:'music',at:[-79,105.6],action:'走进小剧场',tip:'到波浪形屋檐下，进剧场弹一段旋律',badge:'回声',range:7.2,angle:Math.PI},
 {id:'work',name:'双子塔 · 西座',icon:'office',at:[-59.12,40.3],action:'进入西座大堂',tip:'乘电梯去 36 层，在窗边的工作室印一张海报',badge:'云端',range:5},
 {id:'tea',name:'COCO Park',icon:'cup',at:[-197,120.7],action:'调一杯果茶',tip:'找橙色条纹棚，给自己调一杯招牌果茶',badge:'夏日橙',range:4.1},
 {id:'deck',name:'双子塔 · 东座',icon:'camera',at:[59.06,40.3],action:'直达观景台',tip:'登上东座，在塔顶拍一张纪念照',badge:'云上见',range:5},
 {id:'lake',name:'雅宝水库',icon:'water',at:[173.62,308.44],action:'呼唤小黄鸭',tip:'在木栈道吹口哨，叫来一队小黄鸭',badge:'涟漪',range:6,angle:1.96},
 {id:'rail',name:'雅宝站 · B 口',icon:'train',at:[-132,116],action:'选择站口',tip:'搭乘想象中的穿梭列车，在不同出口下车',range:5.3},
 {id:'race',name:'滑板起点',icon:'flag',at:[-6.6,155.4],action:'滑板计时赛',tip:'骑滑板依次穿过发光门，试着刷新自己的纪录',range:4.7},
 {id:'bench',name:'花园长椅',icon:'sun',at:[8.1,139],action:'坐下休息',tip:'歇歇脚，抬头看看街景',range:3},
 {id:'lift',zone:'lobby',name:'高速电梯',icon:'up',at:[0,-5.3],action:'上 36 层',tip:'穿过大厅，到电梯前上楼',range:3.5},
 {id:'lobbyExit',zone:'lobby',name:'广场出口',icon:'exit',at:[0,7.7],action:'返回广场',tip:'离开西座',range:2.5,angle:Math.PI},
 {id:'screen',zone:'studio',name:'设计工位',icon:'monitor',at:[-5,-2.6],action:'设计海报',tip:'在工作站选定你喜欢的城市配色',range:3},
 {id:'print',zone:'studio',name:'彩色打印机',icon:'print',at:[5,-2.4],action:'打印海报',tip:'启动打印机，挂起你的新作品',range:3},
 {id:'light',zone:'studio',name:'会议区',icon:'bulb',at:[6.8,4.4],action:'切换灯光',tip:'调节工作室的照明',range:2.7},
 {id:'studioExit',zone:'studio',name:'下楼电梯',icon:'exit',at:[0,7.3],action:'下楼到广场',tip:'返回西座门口',range:2.2,angle:Math.PI},
 {id:'piano',zone:'concert',name:'星光琴键',icon:'music',at:[0,-3.35],action:'演奏旋律',tip:'走到钢琴前，听一听星星的旋律',range:3.8},
 {id:'musicExit',zone:'concert',name:'剧场出口',icon:'exit',at:[0,7.3],action:'走出剧场',tip:'返回广场',range:2.6,angle:Math.PI},
 {id:'photo',zone:'deck',name:'观景镜',icon:'camera',at:[0,-7.15],action:'拍纪念照',tip:'到玻璃栏杆边，拍下云上的自己',range:4},
 {id:'deckExit',zone:'deck',name:'下楼电梯',icon:'exit',at:[0,8.5],action:'返回街区',tip:'回到东座门口',range:2.65,angle:Math.PI}
]
export const uae:Spot[]=[
 {id:'dub1',name:'哈利法塔',icon:'office',at:[-36,92],action:'俯瞰塔尖',tip:'从广场欣赏 828 米高的塔尖',badge:'塔尖',range:6},
 {id:'dub2',name:'湖边步道',icon:'water',at:[0,118],action:'吹口哨',tip:'在湖边叫来小鸭子',badge:'水岸',range:6,angle:2.9},
 {id:'dub3',name:'棕榈小径',icon:'camera',at:[-139,124],action:'拍纪念照',tip:'换一个角度拍一张合影',badge:'旅人',range:5},
]
export const spawn:Record<City,Point>={bantian:[0,153.8],dubai:[-48,94],custom:[0,0]}
export const race:Point[]=[[-3,138],[3,115],[1,95],[0,81],[-14,80],[-29,81],[-45,83],[-61,86],[-80,98]]
export const stars:Point[]=[[.4,138.5],[1.5,113],[-3,87.2],[-19,79],[-62,86.2],[-89,102.1],[-123,104],[-158.2,110],[-49,36.9],[53.5,41],[.6,18.3],[14.5,126.2],[5,204],[110,222.2],[164.63,324.2],[175.95,290.12]]
export const stationExits:Spot[]=[[-92.12,318.13,'A1'],[-163.66,-7.56,'C2'],[-215.99,243.31,'E1'],[-237.61,292.72,'E2']].map(([x,z,n])=>({id:'rail'+n,at:[Number(x),Number(z)+6],name:'雅宝站 · '+n+' 口',icon:'train',action:'选择站口',tip:'前往其他雅宝站出口',range:5.2}))
export function places(c:City,zone:Zone='outside'){
 const list=c==='bantian'?items.concat(stationExits):c==='dubai'?uae:[]
 return list.filter(o=>(o.zone||'outside')===zone)
}
export const findPlace=(id:string)=>items.concat(stationExits,uae).find(a=>a.id===id)!
export const goalRadius=(o:Spot)=>o.range||3.4
export const itineraries=['vista','cat','plaza','court','arcade','work','deck','music','tea','lake','rail','bench','race']
export function featured(city:City,zone:Zone='outside'){
 return city==='bantian'&&zone==='outside'?itineraries.map(findPlace):places(city,zone)
}
export type View=[number,number,number,number,number,number,number]
export const lenses:Record<string,View>={
 '星空广场':[56,371,36,-12,0,106,49],
 '雅宝水库':[61,371,31,204,0,359,54],
 '西座塔冠':[34,371,12,-63,321,32,58]
}
export const flights:Record<string,View>={
 vista:[-185,229,517,-7,149,0,55],
 dub1:[434,440,529,0,419,0,74],
}
export const views:Record<string,View>={
 cat:[4.55,1.69,133.66,5.3,5.94,108,66],
 arcade:[-5.01,1.73,30,0,6.48,-2,73],
 plaza:[-.87,1.68,83.8,0,2.7,74,66],
 work:[-59,1.75,53.1,-59,4.25,32,71],
 deck:[59,1.75,53,59,4.25,31,71],
 court:[88.6,1.7,137.1,65,9.6,115,68],
 music:[14,29,242,-81,21,155,53],
 tea:[-194.2,1.68,127.1,-198.4,2.15,116,66],
 lake:[173.63,1.68,308.47,201,.36,320,64],
 bench:[6.92,1.67,141.66,10,1.1,139,64],
 race:[-5.69,1.68,156.9,-5.82,1.86,137,68],
 rail:[-132.4,1.67,121,-133.5,2.12,110,65],
 dub1:[-36,1.66,92,0,71,0,77],
 dub2:[0,1.66,118,15,2.16,151,67],
 dub3:[-139,1.66,124,-88,6.15,113,66],
}
/** Portrait views pull back from the wider canopies. Locations and controls stay in the same world. */
export const portraitViews:Record<string,View>={
 court:[99.7,1.68,142,66.45,8.5,113.5,89],
 music:[20,28,255,-79,23,155,57],
 work:[-59,1.679,56.06,-59,4.81,33,79],
 deck:[59,1.679,56.06,59,4.81,33,79],
 arcade:[0,1.68,36,0,9.7,0,87],
 cat:[4.55,1.69,133.66,4.91,8.72,108,83]
}
/** Positions facing the object at a useful distance for interaction. */
export const arrival: Record<string,Point>={
 arcade:[0,18.33],cat:[2.17,152.39],photo:[1.78,-7.81],work:[-59.12,44.35],deck:[59.06,44.35],
 music:[-79,99.35],tea:[-197,123.1],rail:[-132.4,119.69],bench:[7.15,139],
}
export const pitches:Record<string,number>={
 arcade:.51,piano:-.15,bench:-.31,cat:-.443,plaza:.115,work:.229,deck:.229,court:.226,photo:-.08,screen:-.154,print:-.118,rail:.108,music:.266,tea:.071,lift:.143,lake:-.102,
}
export const directions:Record<string,number>={photo:-1.038,music:Math.PI,lake:1.975,bench:Math.PI*.5,work:0,deck:0,tea:0,dub2:2.9}
