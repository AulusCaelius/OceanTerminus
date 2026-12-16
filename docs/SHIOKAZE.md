# 汐風電鉄 307 + 357 · SHIOKAZE RAILWAY
Metres, Y up, X along train, Z inland. Train root translates service.x, rest position 0. Center z=-1.34 platform face z=-.09 sea z=-2.59. In Blender use X,-Z,Y. Rail head y=.30 wheel radius .32, contact y=4.55. x=0 center gangway, car ends x=±.20 .. ±11.8 with couplers to ±12.05. 307 positive x, 357 negative x. 3 bogies x=0,±9.6.
Floor walking surface y=1.10, ceiling y=3.30. Per car absolute x: inner door center 1.55 outer center 9.45 width 1.12 y=1.10..3.11 single sliding into wall toward middle seat row. 6 equal window bays x=2.11..8.89 centers 2.675+i*1.13 width 1.02, y=1.99..3.025; both sides. Cab partition at 10.42. Side walls thickness .08, interior wall z=-.17 or -2.51. Bench x=2.18..8.82 depth .50, cushion top y=1.54 back top 1.96, 14 seat anchors/side/car. Aisle center z=-1.34. Gangway clear width 1.16 height 2.06.
## 乘车

[车内直达](https://auluscaelius.github.io/OceanTerminus/?ride) 从行驶中的 307 号车靠站台侧的长椅开始。按 F 起身，走到另一侧面向长椅按 F 坐下。两节车厢共四排长椅，每排有 14 个落座位置。按 X 蹲下，再按一次站起。按 M 开声音，T 切换时段。触屏的入座和起身按钮在设置面板内。

[从站台出发](https://auluscaelius.github.io/OceanTerminus/?bodycam) 沿右侧站台找到绿色上车标记，车门全开后走进车厢。中部可以穿行，司机室不开放。车程为 77 秒的海上折返循环，线路图是虚构的装饰，途中没有其他可下车站。

## 重建和验证

使用 Blender 5.2.3 LTS、Node 24 和项目锁定的依赖。在项目根目录执行，参数 s02 可换为未使用过的字母数字版本名。

```sh
npm --prefix realtime ci
blender -b --factory-startup --python-exit-code 1 -P tools/train/build.py -- s02
node tools/blender/pack.mjs s02 --train --publish
npm --prefix realtime run build
node --test tools/explore/shiokaze.test.mjs tools/explore/walk.test.mjs
node realtime/serve.mjs
```

在另一个终端从根目录运行以下命令。截图和报告写入 validation。重复运行时为输出目录换新名字。

```sh
mkdir -p validation/realtime validation/release
node realtime/qa/shiokaze.mjs review-1
node realtime/qa/seat.mjs
node realtime/qa/ride.mjs passage-1 passage 17.45
node realtime/qa/rail-gallery.mjs stills-1
node realtime/qa/render.mjs film-1 30 1920 --web
```

- Blender 在后台新建独立的 exports/versions/shiokaze-s02.blend 和同名 GLB。shell.py 生成外壳、车门、车顶和走行部，cabin.py 生成客室及驾驶台。--publish 将校验后的压缩文件写到 realtime/public/assets/shiokaze.glb。
- Three.js 在运行时装配踏板、方向牌、车号、线路图与原创广告，模拟玻璃、座椅、木纹、灯光、吊环和门轮运动。单独打开 Blender 文件时看不到浏览器绘制的文字和这些动态效果。
- 原有 ocean.glb 保持与遮蔽数据匹配。装配时跳过旧车，单独载入新车。v4-walk.ts 只用于旧模型回归测试。新车通行、车门和座位检查直接读取 shiokaze.glb。
- 汐風電鉄为本项目的虚构铁道，尺寸按游戏内空间与参考照片拟定。广告和标记由代码绘制，未嵌入第三方摄影作品。

## 客室近景版本 s04

`tools/train/cabin.py` 生成门柱、扶手、紧急通话器外壳、通风格栅、检修盖板和驾驶台。金属以 chrome、alloy、metal 分组。可用上面的重建命令，选择尚未使用的版本号。运行 `npm --prefix realtime run build` 会自动读取模型字节数，供无 Content-Length 的下载进度估算使用。

`realtime/src/world/cabinFinish.ts` 在车厢坐标中近似灯带和对侧窗框倒影，按光照减弱白天反射。座椅织纹按屏幕导数淡出。`shiokazePrint.ts` 绘制 8 面广告、车内时钟、告示、车门贴和仪表。指针根据场景时刻、车速更新，压力表为装饰模拟。通话按钮与驾驶台无操作功能。开启减少动态后关闭灯闪烁和吊环运动。

在本地服务运行时执行 `node realtime/qa/cabin.mjs cabin-review-1`，输出 8 张固定角度的近景。`node realtime/qa/seat.mjs seat-review-1` 可检查两节车的入座及车内直达。

## 2.0 车体与反光

车身版本 `v20` 补齐挡风玻璃下方的扶手、雨槽、软管、连接杆、检修口和门窗收边。`tools/train/shell.py` 通过两端镜像生成，车门范围留空。压缩的 `shiokaze.glb` 为 1,974,616 字节，46 个图元，共 115,760 个三角面。使用新的版本号重建，避免覆盖旧的 Blender 文件。

`cabinFinish.ts` 与场景共用可平铺的表面纹理。车漆光泽随视角、腰线、下裙板位置变化。木地板在通道中央更光滑。车窗的近似反射按内外视线区分，室内夜景增强灯管倒影。站台受光范围按四扇门的开度变化。

在本地服务运行时用 `node realtime/qa/edition2.mjs review-2` 导出 14 个机位的四时画面及浏览器信息。车厢在运行第 37 秒取景，其他机位在第 5 秒取景。每次选择一个未占用的输出目录名。
