# 深圳坂田 · 双塔漫游

[进入街区](https://yeadon8888.github.io/bantian-walk/)　｜　[双塔全景](https://yeadon8888.github.io/bantian-walk/?spot=vista&time=day)　｜　[水庭落日](https://yeadon8888.github.io/bantian-walk/?spot=court&time=sunset)　｜　[带团团出发](https://yeadon8888.github.io/bantian-walk/?avatar=1)　｜　[迪拜样区](https://yeadon8888.github.io/bantian-walk/?dubai)

一款可以步行、飞行、拍照的独立单人网页游戏。走近星河双子塔的两座入口，去西座大堂搭电梯，到 36 层窗前设计海报，再登上东座看夜景。沿途收集印记，也可以只吹吹水边的风。

## 第一趟怎么玩

1. 点右上角「地图」，选择双塔全景看城市。选择木棉水庭的「取景」看完整屋盖，切到日落。点「直接到达」走到风铃前，按 E 或点画面下方的动作。
2. 从地图去双子塔西座，进大堂。室内也能打开地图，选择高速电梯的「步行引导」。到工作室后先去设计工位，再到打印机。右下角「返回」可直接下楼。
3. 在文化艺术中心试着弹一段 1、3、5、6、5、3、2、1。在棕榈大道找橘猫阿饼，带它散步。雅宝水库边的小鸭听到口哨会游过来。
4. 点步行左侧的奶娃图标，给团团选一套衣服，尝试找齐 16 颗星光。到滑板起点参加九道门计时赛。可以从衣橱下载当前形象的 GLB 文件。
5. 点右下角相机保存无操作界面的照片。设置里可以调整画面质量、查看收集册、切换到其他街区。

| 控制 | 桌面 | 触屏 |
|---|---|---|
| 走动、加速 | WASD、Shift | 左侧摇杆，推到外圈加速 |
| 环顾、缩放 | 鼠标拖动、滚轮，方向键也可环顾 | 拖动画面、双指缩放 |
| 地面活动 | 空格跳跃、E 互动 | 点跳跃或附近的动作提示 |
| 飞行 | F 切换，Q 下降，E 上升 | 点飞行，再点升降键 |
| 地图和时间 | M、N | 右上角地图、太阳 |
| 团团 | C 切换、G 挥手、K 骑车 | 右下角奶娃按钮 |
| 拍照、纯景、退出 | P、H、Esc | 右下角相机、设置、返回 |

## 地图怎么生成

使用 TypeScript、Three.js、WebGL 2 和 Vite。坂田主场景以 [OSM 两座塔楼](https://www.openstreetmap.org/way/1190193566)的中心附近为原点，把经纬度转成以米计的局部坐标。程序读取建筑、水面、道路与地铁口，生成地面与碰撞，再按[建筑公开资料](https://www.gooood.cn/the-shenzhen-galaxy-world-twin-towers-by-aecom.htm)单独制作收分斜冠、幕墙、艺术中心、雨棚、灯具和街景。步行、局部地图和路径搜索使用同一套坐标。

- 主街区约 1.98 × 1.54 公里，双塔以公开标签的 369 米、73 层为参考。缺少高度的街区建筑按层数或类型估算。部分楼宇只制作外观。
- 木棉水庭、景观池、店面、室内布局、空中观景台、站口换乘与角色为游戏创作。远方山体、天际线和绿化有艺术补景。没有真实企业内部数据，游戏不提供现实导航。
- 常规启动直接用随站快照。设置 → 当前街区可输入 WGS84 纬度和经度，向公共 Overpass 实例请求约 830 米见方的数据，生成通用街区。也可以检查坂田地图更新。更新由玩家主动触发，受公开数据、网络和服务限流影响。游戏没有实时摄像头、人车追踪或 Google Maps 资源依赖。
- 坐标查询会把所选范围发给地图服务。进度、画面设置和自选数据只保存在当前浏览器本地。清理站点数据会清除记录。

## 本地运行和发布

使用 Node.js 22.14+ 和近期支持 WebGL 2 的浏览器。首次拉取后执行以下命令。

```sh
npm ci
npm run dev
```

打开 [本机开发页](http://127.0.0.1:5197/)。以下命令依次验证投影和路径、打包静态页面、在 Chrome 中实测关键流程。

```sh
npm test
npm run build
npm run e2e
```

没有安装系统 Chrome 时可先运行 `npx playwright install chromium`，再运行 `CHROMIUM=bundled npm run e2e`。测试默认使用端口 4197，也能用 `SITE=https://yeadon8888.github.io/bantian-walk/ npm run e2e` 在已发布页面上执行。测试通过隔离浏览器运行。

`npm run map` 用 Overpass 刷新仓库内的坂田数据。也能用 `npm run map -- --from public-overpass-export.json` 读取已有导出。更换地图后重新测试路线和入口。

站点发布使用 GitHub Pages 的 `gh-pages` 分支根目录。提交并推送 `main` 后，在有写入权限的本地执行 `npm run pages`。脚本检查构建文件名单，用临时索引发布静态目录，保留原有发布历史。无服务端数据库和账号依赖。

## 来源

- [75 条案例与技术资料](docs/RESEARCH.md) · [场景开发提示词和验收思路](docs/PROMPTS.md)
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0 和可下载的数据](public/data/README.md)
- [Poly Haven CC0 天空和纹理](public/materials/README.md) · [Three.js MIT](public/three-LICENSE.txt) · [马善政字体 OFL](public/MaShanZheng-OFL.txt)

