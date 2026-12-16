# 海边终着站 · Ocean Terminus

**[▶ 进入海边终着站 · Live demo](https://auluscaelius.github.io/OceanTerminus/)**　·　[夕照商店街](https://auluscaelius.github.io/OceanTerminus/?view=street&hour=17.45)　·　[夜间巡游](https://auluscaelius.github.io/OceanTerminus/?film&hour=20.5)

![Station platform](preview/platform.jpg)

Walk through a seaside town, ride a green train over the water and follow the steps to a hilltop shrine. Built with Three.js, TypeScript, GLSL and WebGL 2.

沿着站台的绿色标记上车，穿过两节车厢，等电车折返回站。也可以穿过木造候车厅，上山去神社，或沿海岸走到灯塔。

## 操作 · Controls

| 按键 | 操作 |
|---|---|
| WASD / Shift | 行走与快走 · Walk / run |
| 鼠标 / Esc | 环顾与释放指针 · Look / release |
| 1–8 / R | 切换机位与回站 · Viewpoints / reset |
| M / T | 环境声音与时段 · Sound / time of day |
| C / Space | 电影巡游与暂停 · Tour / pause |
| G / H / P | 保存图片、隐藏界面、性能 · Screenshot / HUD / stats |

触屏左侧移动，右侧环顾。首次加载约 20 MB，需要支持 WebGL 2 和浮点颜色缓冲的浏览器。若运行不流畅，可在右上角设置降低反射或画质。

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

Open [localhost:4176](http://127.0.0.1:4176/). Deploy the contents of `realtime/dist` as a static site. Run the geometry and navigation tests from the repository root with `node --test --test-concurrency=1 tools/explore/*.test.mjs`.

[渲染技术说明](docs/ATMOSPHERE.md) · The public edition includes the real-time application, optimized GLB assets and tests. Original Blender working files and offline film are excluded.

![Island](preview/island.jpg)

## License

Original code is available under the [MIT License](LICENSE). Original models, baked asset data and preview images are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit **Ocean Terminus by AulusCaelius**, link to this repository and indicate changes.

See [third-party notices](THIRD_PARTY_NOTICES.txt) for Three.js and meshoptimizer. Rendering inspiration came from [Tokyo Platform](https://github.com/norio/tokyo-platform).
