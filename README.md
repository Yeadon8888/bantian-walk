# 深圳坂田 · 双塔漫游

[开始步行](https://yeadon8888.github.io/bantian-walk/)　｜　[双塔全景](https://yeadon8888.github.io/bantian-walk/?spot=vista&time=day)　｜　[水庭落日](https://yeadon8888.github.io/bantian-walk/?spot=court&time=sunset)　｜　[与团团同行](https://yeadon8888.github.io/bantian-walk/?avatar=1)　｜　[迪拜样区](https://yeadon8888.github.io/bantian-walk/?dubai)

一款独立的单人 3D 网页游戏。你可以从深圳龙岗坂田的星河双子塔出发，走进西座大堂，到 36 楼设计一张海报，再到东座看夜景。也可以在雅宝水库叫来小鸭，和橘猫阿饼拍一张合照。

[![游戏实机画面 · 木棉水庭日落](docs/images/pavilion.jpg)](https://yeadon8888.github.io/bantian-walk/?spot=court&time=sunset)

| [升空看星河双塔](https://yeadon8888.github.io/bantian-walk/?spot=vista&time=day) | [走到棕榈大道](https://yeadon8888.github.io/bantian-walk/?time=day) |
|---|---|
| ![空中全景](docs/images/skyline.jpg) | ![从街面仰望](docs/images/avenue.jpg) |
| [玻璃雨廊灯光秀](https://yeadon8888.github.io/bantian-walk/?spot=arcade&time=night) | [捎上团团](https://yeadon8888.github.io/bantian-walk/?avatar=1) |
| ![夜间点亮星光雨廊](docs/images/arcade.jpg) | ![相机里团团和阿饼的合照](docs/images/companions.jpg) |

这些是浏览器实机画面与游戏相机导出的照片。雨廊灯光和合影需要在场景内操作。

## 第一趟怎么玩

1. 点「地图」，选木棉水庭。「取景」可以看到完整屋盖。「直接到达」把你送到风铃前，按 E 或点风铃。双击空地可以短距离自动走过去。
2. 选星光雨廊并直接到达，抬头点穹顶切换灯光。试试星空广场的音乐喷泉，在文化艺术中心的小剧场弹一段 1、3、5、6、5、3、2、1。
3. 去双子塔西座，进大堂。室内也能开地图，选择高速电梯的「步行引导」。到 36 层先去设计工位，再到打印机。东座有三组观景镜。室内点右下角「返回」即可离开。
4. 点击步行左侧的奶娃图标换装，找齐 16 颗星光，参加九道门的滑板计时赛。按 P 拍照，步行时可以让团团面对相机挥手、欢呼或跳舞。衣橱能导出当前角色，保留关节层级及 8 段 GLB 动画。
5. 手机竖屏从空中看双塔，点击「步行」落地。手指在画面上拖动环顾，左侧摇杆移动。详见[操作说明](docs/PLAY.md)。

| 控制 | 桌面 | 触屏 |
|---|---|---|
| 移动、加速 | WASD、Shift | 摇杆推到外圈加速 |
| 环顾、缩放 | 鼠标拖动、滚轮，方向键也可环顾 | 拖动画面、双指缩放 |
| 跳跃、互动 | 空格、E，或点击物体 | 点跳跃或附近的动作提示 |
| 飞行 | F 切换，Q 下降，E 上升 | 点飞行、升降键 |
| 地图、时段 | M、N | 地图、日光图标 |
| 团团 | C 切换、G 挥手、K 骑车 | 奶娃图标 |
| 拍照、纯景、退出 | P、H、Esc | 相机、设置、返回 |

## 地图与精度

游戏以 TypeScript、Three.js 和 WebGL 2 实现。把经纬度投影到以米为单位的本地坐标，建筑、水体、路网、碰撞、导航和小地图共用这个坐标系。

- 坂田步行区约 1.98 × 1.54 公里，含 319 条建筑轮廓记录，过滤地下部分。[双塔](https://www.openstreetmap.org/way/1190193566)以公开标签的 369 米、73 层为参考。依照[建筑公开资料](https://www.gooood.cn/the-shenzhen-galaxy-world-twin-towers-by-aecom.htm)制作收分塔身、斜冠、分层幕墙和艺术中心。玻璃后的普通楼层使用带视差的室内着色，西座大堂、工作室、小剧场与东座观景台另有可进入的三维空间。
- 坂田外围使用另外 2,595 条楼宇轮廓、1,104 条道路和 29 个水域轮廓。远山由 221 × 221 个高程采样点生成。近景经过整平，树木、行人、车流和光照为游戏模拟。缺少高度的建筑按层数或类型估算。
- 木棉水庭、星光雨廊、景观池、栈道、店面、室内布局、观景台和站口换乘均为游戏创作。没有使用企业内部资料。游戏不提供测绘精度、现实导航或实时人车追踪。
- 日常游玩使用包内快照。「设置 → 当前街区」可粘贴 WGS84 经纬度或直接包含坐标的 Google 地图长链接。匹配到坂田地标可以直接选精细场景。也可点「载入自选街区」，使用公共 Overpass 服务查询约 830 米见方的 OSM 数据并生成通用街景。数据缺失、未标注屋高或服务限流都会影响效果。游戏只在本地解析链接里的数字，不读取 Google 图像或三维瓦片。
- 主动查询会把选定范围发给地图服务。进度、设置和自选数据只存在浏览器本地。「数据来源 → 导出地图」保存快照，「当前街区 → 导入快照」可以断网载入。内置坂田快照可单独更新和还原。

### 让一份地图变成街拍游戏

[下载示例 JSON](https://raw.githubusercontent.com/Yeadon8888/bantian-walk/main/docs/examples/bantian-photo.json)，在「设置 → 当前街区 → 导入快照」中打开。示例来自坂田双塔正中 834 米见方的公开地图，包含 135 条线面记录与 25 个点。它会替换上次自选街区，保留坂田精细场景。

- 开场镜头根据建筑高度、朝向和屏幕比例选位置。地图中匹配到双塔的 OSM 编号、地理位置和轮廓时，游戏会用专门制作的塔身和斜冠。其他地块按规则生成，远景和绿化为装饰。
- 游戏选取最多 6 个街拍点，逐个查找能站立、能走到的位置。打开地图，选东座，点「取景」后切回步行，或选择「步行引导」。走近青色街拍牌按 E 拍地标照。合照可带着楼名下载，印记保存在「收集册」。
- 其他区域的楼宇标注和可通行状况不同，可能只生成少量拍照点。可以点地图空地设置目的地。「设置 → 当前街区 → 深圳坂田」返回精细场景。

| 自选街区 · 东座街拍牌 | 相机导出的团团合影 |
|---|---|
| ![自动生成的街拍点](docs/images/east-board.jpg) | ![地标合影](docs/images/street-photo.jpg) |

示例 JSON 数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。示例是[坂田数据](public/data/bantian.json)的局部裁剪。

### 迪拜样区

从哈利法塔的阶梯形外轮廓看第二种城市形态。进入「湖边步道」吹口哨，或者在「棕榈小径」与团团合影。地图覆盖哈利法塔周边约 1.13 公里见方，步行区外为示意远景。

| [日落](https://yeadon8888.github.io/bantian-walk/?dubai&time=sunset) | [夜景](https://yeadon8888.github.io/bantian-walk/?dubai&time=night) |
|---|---|
| ![迪拜黄昏](docs/images/dusk-dubai.jpg) | ![哈利法塔夜景](docs/images/night-dubai.jpg) |

## 开发和验证

使用 Node.js 22.14+ 和支持 WebGL 2 的近期浏览器。首次拉取后执行以下命令。

```sh
npm ci
npm run dev
```

打开[本机开发页](http://127.0.0.1:5197/)。以下命令分别用于自动测试、验证全部游玩路径、构建网页、试玩生产版、导出离线游戏和验证角色模型。

```sh
npm test
npm run paths
npm run build
npm run e2e
npm run models
PORTABLE=1 npm run e2e
```

- 仅需打包单文件时可运行 `npm run offline`，然后双击 `portable/坂田漫游.html`。运行 `npm run models` 还会将 4 份 GLB 放入 `portable/团团模型/`，逐个验证文件并重新播放动画。
- 测试默认调用本机 Chrome。没有安装时可选 `npx playwright install chromium`，然后给浏览器测试命令增加 `CHROMIUM=bundled`。生产版测试默认使用 4197 端口，也能用 `SITE=https://yeadon8888.github.io/bantian-walk/ npm run e2e` 实测线上站点。
- `npm run map` 通过 Overpass 更新坂田主街区，或用 `npm run map -- --from public-overpass-export.json` 读取 Overpass 导出。`npm run horizon` 更新外围和地形，已有缓存时可加 `-- --reuse`。更新后重新核对入口和岸线。
- GitHub Pages 以 `gh-pages` 分支根目录为发布源。在有写权限的本地推送干净的 `main` 后运行 `npm run pages`，脚本检查构建文件清单，使用临时索引发布并保留历史。

## 资料

- [75 条案例与技术资料](docs/RESEARCH.md) · [场景提示词和验收思路](docs/PROMPTS.md) · [实机验证](docs/VERIFICATION.md)
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL、地图快照和高程来源](public/data/README.md)
- [Poly Haven CC0 天空和地面纹理](public/materials/README.md) · [Three.js MIT](public/three-LICENSE.txt) · [马善政字体 OFL](public/MaShanZheng-OFL.txt)
