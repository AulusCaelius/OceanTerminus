# 海边终着站 · Ocean Terminus 2.0

**[▶ 沿线影集 · Gallery](https://auluscaelius.github.io/OceanTerminus/)**　·　[第一人称步行](https://auluscaelius.github.io/OceanTerminus/?bodycam)　·　[进入 3D 场景](https://auluscaelius.github.io/OceanTerminus/index.html)　·　[夕照商店街](https://auluscaelius.github.io/OceanTerminus/?view=street&hour=17.45)　·　[夜间巡游](https://auluscaelius.github.io/OceanTerminus/?film&hour=20.5)

![汐風電鉄停靠海边终着站](preview/platform.jpg)

[夕照站台漫步](https://auluscaelius.github.io/OceanTerminus/?bodycam&hour=17.45)　·　[77 秒沿线短片](https://auluscaelius.github.io/OceanTerminus/gallery/#film)　·　[2.0 版本说明与性能](docs/OCEAN_2.md)

2.0 加入海雾、低角度斜光和随风变化的波面。走到站台边，等车门打开，按 F 坐下。按 T 切到夜晚，可以看到车内的光落在候车标记上。

Walk through a seaside town, ride a green train over the water and follow the steps to a hilltop shrine. Built with Three.js, TypeScript, GLSL and WebGL 2.

[坐进汐風電鉄 307 号车](https://auluscaelius.github.io/OceanTerminus/?ride)　·　[车内四时影集](https://auluscaelius.github.io/OceanTerminus/gallery/#salon/day)　·　[列车建模与重建](docs/SHIOKAZE.md)

沿着站台的绿色标记上车，穿过贯通道，走进 357 号车。按 F 在窗边入座或起身，等电车折返回站。也可以穿过木造候车厅，上山去神社，或沿海岸走到灯塔。

![汐風海岸線](preview/salon.jpg)

## 项目结构 · Project map

| 目录 | 内容 |
|---|---|
| [realtime/gallery](realtime/gallery) | 沿线影集、步行路线和巡游短片 |
| [realtime/src](realtime/src) | TypeScript 应用、机位、列车时钟和操作界面 |
| [atmosphere](realtime/src/atmosphere) · [world](realtime/src/world) | 天空、海水、灯光、GLSL 材质和场景装配 |
| [explore](realtime/src/explore) | 人物移动、碰撞、上下车与空间音效 |
| [tools/train](tools/train) | 汐風電鉄 307 / 357 车体、内装、车门、车顶与底盘生成器 |
| [tools/props](tools/props) · [tools/hall](tools/hall) | Blender Python 港口道具与候车厅生成器 |
| [tools/blender](tools/blender) | GLB 导出、Meshopt 压缩、几何检查和 C++ 遮蔽烘焙 |
| [realtime/qa](realtime/qa) · [tools/explore](tools/explore) | 浏览器测试、巡游视频渲染与路线回放 |

### 源码构成 · Source breakdown

按 Git 索引中的源码字节数统计，包含测试与制作工具，排除自动生成的住宅表、模型及数据。内嵌 GLSL 计入所在的 TypeScript 文件。运行 `python3 tools/languages.py` 可复算，结果可能与 GitHub 侧栏不同。

| Language | Files | Bytes | Share |
|---|---:|---:|---:|
| TypeScript | 55 | 347,804 | 43.1% |
| JavaScript | 56 | 264,051 | 32.7% |
| Python | 21 | 137,809 | 17.1% |
| CSS | 3 | 20,690 | 2.6% |
| C++ | 1 | 11,692 | 1.4% |
| HTML | 4 | 10,090 | 1.3% |
| GLSL | 1 | 9,686 | 1.2% |
| Shell | 6 | 5,084 | 0.6% |

![站台夕照](preview/walk.jpg)

## 操作 · Controls

| 按键 | 操作 |
|---|---|
| X | 下蹲 / 站起 · Crouch |
| F | 车厢长椅旁入座 / 起身 · Sit / stand |
| V | 飞行 / 落地 · Fly / land |
| WASD / Shift | 行走与快走 · Walk / run |
| 鼠标 / Esc | 环顾与释放指针 · Look / release |
| 1–8 / R | 切换机位与回站 · Viewpoints / reset |
| M / T | 环境声音与时段 · Sound / time of day |
| C / Space | 电影巡游与暂停 · Tour / pause |
| G / H / P | 保存图片、隐藏界面、性能 · Screenshot / HUD / stats |

从影集点击「第一人称」进入，单击画面锁定鼠标。镜头随实际步幅起伏，穿过低矮车门时自动降低视高。按 M 开启脚步与环境声。开启系统的减少动态效果可停用头部晃动。

触屏左侧移动，右侧环顾。首次加载约 22 MB，需要支持 WebGL 2 和浮点颜色缓冲的浏览器。若运行不流畅，可在右上角设置降低反射或画质。

![Shopping street](preview/street.jpg)

## 本地开发 · Development

Use Node.js 24 and npm. Models and baked occlusion are included in the repository.

```sh
git clone https://github.com/AulusCaelius/OceanTerminus.git
cd OceanTerminus
npm --prefix realtime ci
npm --prefix realtime run dev
```

Open [localhost:5176](http://127.0.0.1:5176/). For a production build and local preview run

```sh
npm --prefix realtime run build
node realtime/serve.mjs
```

Open [localhost:4176](http://127.0.0.1:4176/). Run `npm --prefix realtime run build:pages` to include the gallery, walking routes and short film. Deploy the contents of `realtime/dist` as a static site. Run `sh tools/check.sh` from the repository root to build the app and verify the recorded journeys.

## 资产制作 · Asset pipeline

[建模与重建指南](docs/AUTHORING.md)　·　[光照与海面](docs/ATMOSPHERE.md)

```sh
sh tools/rebuild.sh models  # Generate editable Blender scenes for the harbour and hall
sh tools/rebuild.sh island  # Recompute and compare vertex occlusion from the shipped GLB
```

The generators use Blender 5.2.3 LTS. Island baking requires a C++17 compiler. The original island .blend files are excluded. The gallery includes a 77-second tour at 1080p/30 fps. You can run the viewer without Blender.

![Island](preview/island.jpg)

## License

Original code is available under the [MIT License](LICENSE). Original models, baked asset data and preview images are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit **Ocean Terminus by AulusCaelius**, link to this repository and indicate changes.

See [third-party notices](THIRD_PARTY_NOTICES.txt) for Three.js and meshoptimizer. Rendering inspiration came from [Tokyo Platform](https://github.com/norio/tokyo-platform).
