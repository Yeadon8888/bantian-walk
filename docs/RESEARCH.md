# 坂田漫游调研笔记

2026-12-27，开发前阅读 75 个独立链接。先由已有案例索引定位候选，使用 SDN 读取 33 个 X 源（含缓存，迪拜原帖另做实时复核），再读取 30 个 GitHub 项目的说明及 12 项实地与平台资料。每一条是一次来源判断，同一串提示不拆作多个案例。仅检查过说明的项目不代表已经运行或获准复用。作者自报的制作时间、用量和模型未独立验证。

## 最接近的案例

[迪拜原帖](https://x.com/abhagsain/status/2131659049246581024) 描述了游戏化的开放道路，作者提到由 OSM 提供数据、Blender 制作模型、浏览器渲染。未从这条帖子核实完整公司内景的来源。对坂田而言，最影响辨识度的是双塔的收分、幕墙、塔冠，和西南侧文化艺术中心的波浪立面。工位、咖啡店、小动物和任务均可另行设计。

X 没有可用的 SDN 关键词接口，直连搜索页也失败。采用已知公开链接逐条读取正文或视频说明。没有向付费搜索服务提交请求。Astra 是公开索引和相关帖子中的拼写，没有确认名为 Ostra 的独立版本。详细的用法见[提示词](PROMPTS.md)。

## 01　X 原帖与演示说明

| # | 来源 | 对这个项目的用处或限制 |
|---:|---|---|
| 1 | [海边小镇与灯塔](https://x.com/Pengyiweipyw/status/2134527972325671036) | 从街面和高处都看得见同一对塔，方便找回方向。 |
| 2 | [竞速世界改夜景](https://x.com/TokenGremlin/status/2132062028676112460) | 将时间和材质变化与驾驶、碰撞逻辑分离，单独回归。SDN 返回视频说明。 |
| 3 | [涩谷街头](https://x.com/SuguruKun_ai/status/2131953259095204072) | 作者建议保留连续路线、可识别路口、实体造型和截图批评过程。 |
| 4 | [探索伙伴](https://x.com/wilhelmsenchris/status/2133188028822868109) | 伙伴可参与行动。让玩家在路上遇见、照顾小动物。 |
| 5 | [墨西哥城上空](https://x.com/eminimnim/status/2132952592451829777) | 高空模式要能读懂地形、街道与步行路线的联系。 |
| 6 | [未来城市竞速](https://x.com/aliromman/status/2132883397731377395) | 检查启动、转向和贴地运动时的速度感，不照搬作者帧率数字。 |
| 7 | [Sunwind](https://x.com/TokenGremlin/status/2131553197080576035) | 浏览器可从程序几何构造小体积世界，把细节预算留给近景。 |
| 8 | [暴风城市](https://x.com/TokenGremlin/status/2131546330287784256) | 角色骨骼和天气独立制作，先看鞋底是否贴地。 |
| 9 | [迪拜道路](https://x.com/abhagsain/status/2131659049246581024) | 本人提到 OSM、Blender、Three.js 和联机。没有证据说明每家公司的室内都能进入。 |
| 10 | [未来都市预览](https://x.com/xikhar/status/2131710174582960467) | 先区别预览和可玩的版本，交付实际链接与操作入口。 |
| 11 | [旧金山街区](https://x.com/TahsinAmio/status/2133626748017459411) | 地标要独立建模，重复灯窗要批量绘制，地形和城市数据分层。 |
| 12 | [古罗马城市](https://x.com/Christos_antono/status/2133474082456801493) | 让自由漫游和有目标的任务在同一个空间成立。 |
| 13 | [城堡与坐骑](https://x.com/TokenGremlin/status/2133285790893633568) | 高处重新看一眼已经步行穿过的场景，增加路线记忆。 |
| 14 | [第一视角跑酷](https://x.com/DannyLimanseta/status/2132134233363873956) | 贴墙看镜头和手脚，行走稳定性先于速度。 |
| 15 | [涂鸦城](https://x.com/DenisMozhaysky/status/2134527146106531968) | 短演示也需要直接试玩入口。 |
| 16 | [跨空间门户](https://x.com/konstipaulus/status/2133218342785720624) | 进出房间应保留来路，不能从另一个出口掉进墙里。 |
| 17 | [未来多片区](https://x.com/RezAIT00/status/2132096974149104007) | 把窗格、饰面和植物放到可复用生成器，避免逐件下载。 |
| 18 | [城市下坡骑行](https://x.com/Split82/status/2133258388536701074) | 前方要能看清落点，镜头不可过近或追随小抖动。 |
| 19 | [山路驾驶](https://x.com/LexnLin/status/2132279413462974506) | 用连续弯道测转向视角，不把一张静帧当作手感。 |
| 20 | [驾驶模拟器](https://x.com/bijanbowen/status/2132165713830015153) | 控制器输入与运动积分分层，便于兼容触屏。 |
| 21 | [矿业小镇](https://x.com/boneGPT/status/2132173400059564392) | 让附近的角色给出目标和回报，地标之间有理由往返。 |
| 22 | [国风小镇扩建](https://x.com/soloplayer_lee/status/2133383607247090043) | 天气、人物工作和环境声优先服务于街巷生活。 |
| 23 | [未剪辑城市试玩](https://x.com/Arm4x/status/2132194769207992803) | 连续过路、转角、停下、进入建筑，观察穿插和卡顿。 |
| 24 | [喀麦隆村落](https://x.com/AllanLomie/status/2133465725465510296) | 保留地点的本地字样、色彩和建筑语汇。 |
| 25 | [第三人称长提示](https://x.com/TokenGremlin/status/2132350951847530984) | 场景写清用途，工位要看得出有人在使用。 |
| 26 | [车辆与街市指令](https://x.com/TokenGremlin/status/2132063169350615307) | 区分主角座驾、交通路人和商店，先解决空间关系。 |
| 27 | [微缩城镇提示](https://x.com/emollick/status/2131560241426825364) | 交互后让场景产生看得见的改变。 |
| 28 | [动作原型指令](https://x.com/Av1dlive/status/2132106300284878972) | 同一项动作应多次试用，明确体感验收。 |
| 29 | [七步城市资产](https://x.com/EvoLinkAi/status/2131749181270159557) | 逐类设计车辆、行人、街区、地标，最后组合与测帧。没有调用付费生成服务。 |
| 30 | [角色比例工作流](https://x.com/rewind02/status/2132097248649531664) | 先检查模型轮廓和关节，再做头饰、背包等小配件。 |
| 31 | [一家人最熟悉的地方](https://x.com/alt_w_v_g/status/2131778448167198869) | 把街角细节和低门槛的探索放在首位，不采集个人行踪。 |
| 32 | [雨后南方老街](https://x.com/evanpunk2077/status/2132675010368061453) | 观察路面材质、店招、光色、湿地与声景，转译到现代深圳。 |
| 33 | [高低错落的箱庭](https://x.com/alanzwxie/status/2132674059494367310) | 避开等高方块阵列，给楼群增加天际线和夜间变化。 |

## 02　GitHub 项目与工具

| # | 来源 | 对这个项目的用处或限制 |
|---:|---|---|
| 34 | [momozi1996/awesome-gpt-6.3-astra-games](https://github.com/momozi1996/awesome-gpt-6.3-astra-games) | 跨语言索引和原帖链接。仅把同一来源算一次，节选与完整原文分开。 |
| 35 | [DIY0R/tashkent-3d](https://github.com/DIY0R/tashkent-3d) | 最贴近的地面漫游案例之一。普通楼由数据生成，关键地点人工丰富，步行对轮廓做碰撞。 |
| 36 | [juliannunezbarrero/bogotown](https://github.com/juliannunezbarrero/bogotown) | 城市场景中切换步行、乘车与飞行。MIT 代码与第三方资源分开授权。 |
| 37 | [berserk-source/vilnius-3d-game](https://github.com/berserk-source/vilnius-3d-game) | 用 OSM 支撑玩法，用本地测绘服务呈现外观。城市专属网格不能直接迁到坂田。 |
| 38 | [egore/openstreetmap-racer](https://github.com/egore/openstreetmap-racer) | Godot 4 读本地 OSM 跑车，通过湿地、玻璃和后处理建立视觉层次。 |
| 39 | [shalenchanka/Tyaicoon](https://github.com/shalenchanka/Tyaicoon) | 城市制作流程可组织照片和地块档案。GPL 项目只研究工作流。 |
| 40 | [kamil2143/lublin-drive-game](https://github.com/kamil2143/lublin-drive-game) | 以 Cesium 配 Google 影像，另备 OSM 道路图。需要服务条件，不能假设深圳同等覆盖。 |
| 41 | [Jintian-JTST/oxford-break](https://github.com/Jintian-JTST/oxford-break) | 真实校园地理与风格化网格可一起发布在 Pages。仅参考地理组织。 |
| 42 | [dannisliang/ActionStreetMap-framework](https://github.com/dannisliang/ActionStreetMap-framework) | 实时构建城市需把建筑、道路、水体分派给专用生成器。README 标出的未完成项不能当作现成功能。 |
| 43 | [anythingeverything556-blip/browser-flight-sim](https://github.com/anythingeverything556-blip/browser-flight-sim) | 地形飞行强调远近切换和起降位置，适合检验高空视野。 |
| 44 | [StrandedKitty/streets-gl](https://github.com/StrandedKitty/streets-gl) | 实时 OSM 渲染、大尺度地形分级与矢量瓦片组合，是后续扩城参考。 |
| 45 | [tordanik/OSM2World](https://github.com/tordanik/OSM2World) | 离线把 OSM 转成三维模型的候选，室内逻辑和任务需要自己做。 |
| 46 | [clement-igonet/threejs-maplibre](https://github.com/clement-igonet/threejs-maplibre) | 提出地图与游戏引擎互通，README 说明代码尚待补齐，未用作依赖。 |
| 47 | [gboeing/osmnx](https://github.com/gboeing/osmnx) | 分别建模步行、骑行与机动车网络。园区缺路处还要补步行逻辑。 |
| 48 | [osmcode/osmium-tool](https://github.com/osmcode/osmium-tool) | 适合从较大 OSM 文件裁出地块。首版直接取小范围要素。 |
| 49 | [tyrasd/osmtogeojson](https://github.com/tyrasd/osmtogeojson) | 关系、多边形和孔洞处理可参考。小范围管线先处理独立 way，不承诺完整 GIS 支持。 |
| 50 | [protomaps/PMTiles](https://github.com/protomaps/PMTiles) | 单文件按段取瓦片，适合后续扩张到多片区。 |
| 51 | [protomaps/basemaps](https://github.com/protomaps/basemaps) | 把数据和样式分开准备，便于地图图例与世界使用同一语义。 |
| 52 | [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | 适合俯视矢量制图。当前场景可由同一批世界坐标绘制游戏导览。 |
| 53 | [CesiumGS/cesium](https://github.com/CesiumGS/cesium) | 可扩展为地球级三维浏览，当前步行区只需米制局部坐标。 |
| 54 | [NASA-AMMOS/3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) | 可在 Three.js 中流式呈现有使用权的 3D Tiles，数据授权需单独确认。 |
| 55 | [googlemaps/js-three](https://github.com/googlemaps/js-three) | 在 Google 底图上叠加模型的官方方案，不提供办公室结构。 |
| 56 | [visgl/deck.gl](https://github.com/visgl/deck.gl) | 大量地理要素用分层 GPU 渲染，适合后续分析数据覆盖。 |
| 57 | [OvertureMaps/overturemaps-py](https://github.com/OvertureMaps/overturemaps-py) | 可按边界框选取另一套开源要素，未并入本版。 |
| 58 | [microsoft/GlobalMLBuildingFootprints](https://github.com/microsoft/GlobalMLBuildingFootprints) | 遥感轮廓是补缺候选，仍要检查区域可用性、误识别和数据条款。 |
| 59 | [mapbox/earcut](https://github.com/mapbox/earcut) | 不规则建筑和水域需要对轮廓三角化，不能全用包围盒。 |
| 60 | [mrdoob/three.js](https://github.com/mrdoob/three.js) | 直接采用的渲染依赖。用可编程材质、实例化和实体网格组织游戏。 |
| 61 | [gkjohnson/three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 高面数场景可加速射线查询。规则地块优先简化碰撞体。 |
| 62 | [blender/blender](https://github.com/blender/blender) | 可建模、绑定和导出资产。程序化方案便于直接调整塔冠、立面和衣饰。 |
| 63 | [Zylann/godot_heightmap_plugin](https://github.com/Zylann/godot_heightmap_plugin) | 高度场分级与草木是远郊扩展方向，未拿它推断实测高程。 |

## 03　城市、数据与平台

| # | 来源 | 对这个项目的用处或限制 |
|---:|---|---|
| 64 | [深圳市政府](https://www.sz.gov.cn/cn/zjsz/fwts_1_3/tzfw/tzhj/content/post_10533516.html) | 双塔在龙岗区坂田街道，地上 73 层。 |
| 65 | [龙岗区政府](https://www.lg.gov.cn/zjlg/qwlg/lg/content/post_13030498.html) | 星河 WORLD·COCO Park 位于双塔下，雅宝站可达。 |
| 66 | [AECOM 项目说明](https://aecom.com/projects/shenzhen-galaxy-twin-towers/) | 整体意象来自竹笋和山水。该英文页的高度标注前后矛盾，取下条设计资料与 OSM 一致的 369 米。 |
| 67 | [谷德刊载的 AECOM 设计说明](https://www.gooood.cn/the-shenzhen-galaxy-world-twin-towers-by-aecom.htm) | 查看总平面、塔身剖面、斜冠、弧形金属条、剧院、星空广场与室内实景。独立构造模型，未分发原图。 |
| 68 | [OSM 版权说明](https://www.openstreetmap.org/copyright) | 保留显著署名、数据许可和获取游戏所用数据的途径。 |
| 69 | [Google 3D 覆盖说明](https://developers.google.com/maps/documentation/javascript/3d/coverage) | 全球地形覆盖与有建筑的实景表面覆盖不同，未验证目标街区有可用的完整表面。 |
| 70 | [Google Photorealistic 3D Tiles](https://developers.google.com/maps/documentation/tile/3d-tiles) | 需要计费项目、密钥和署名。本项目不申请密钥或依赖该服务。 |
| 71 | [Google Maps Platform 条款](https://cloud.google.com/maps-platform/terms) | 将 Google 仅作为可选展示方案调研，未下载、描摹或打包 Google 瓦片。 |
| 72 | [西座 OSM way](https://www.openstreetmap.org/way/1190193566) | Overpass 返回独立建筑轮廓、层数和高度。 |
| 73 | [东座 OSM way](https://www.openstreetmap.org/way/1190193567) | 两塔中心约相隔 118 米，东西两座独立着地。 |
| 74 | [雅宝水库 OSM way](https://www.openstreetmap.org/way/221900172) | 保留水岸折线供游戏碰撞和导览使用。 |
| 75 | [商业体 OSM way](https://www.openstreetmap.org/way/727054447) | 保留商业综合体占地，临街业态用原创招牌表现。 |

## 选型

- 地图层采用小范围 OpenStreetMap 数据快照、本地投影与可重复转换，无需把密钥放进网页。楼高按来源分级。公开地图中的地块不能推断公司工位、室内装修或实时的人车位置。
- 游戏采用 TypeScript、Three.js、WebGL 2 与 Vite。场景只占几公里，直接按米布置模型、碰撞体与交互点。近景用专用几何，远楼共享材质。单人进度可由静态站点与本机存档支持。
- Google 方案可在覆盖充分且有相应项目权限时另做独立展示。当前方案不取用 Google Maps 纹理、街景或三维网格。涉及中国大陆商业地图、定位和导航业务时需要另行评估当地要求。本作品是经过艺术化处理的游戏场景，不提供导航。
