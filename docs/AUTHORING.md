# 建模、导出与验证 · Asset pipeline

公开版附带运行所需的三个 GLB 和一份顶点遮蔽数据。场景以米为单位，Blender (X, Y, Z) 对应 Three.js (X, Z, −Y)。海面高度为 0，站台为 0.60 m，铁轨沿 X 轴延伸。

在仓库根目录使用 Node 24 执行 `npm --prefix realtime ci`。以下命令在 macOS、Blender 5.2.3 LTS、Apple Clang 和 Node 24 上验证。其他安装位置可设置 `BLENDER` 和 `CXX`，分别指向 Blender 与 C++17 编译器。

## 从零生成港口与站厅

```sh
sh tools/rebuild.sh models
```

[港口](../tools/props) 用 Python 生成渔船、轻卡、自行车和渔具。[候车厅](../tools/hall) 先建造木构、座椅和票柜，再移动门口吊灯，按 64 条射线计算近距离遮蔽。脚本会在 `blender_work/` 生成可编辑的 Harbour-v1、Hall-v1、Hall-v3，在 `exports/` 生成 GLB 和原生备份。现有工作文件会保留，重复运行时会重新检查已有模型。修改生成代码后请在全新副本中重建，或给单独的导出命令选择新标签。

```sh
sh tools/props/export.sh prepare harbour02
sh tools/props/export.sh check harbour02
node tools/props/verify.mjs harbour02
```

`prepare` 创建模型，`check` 重新打开并导出，`publish` 会替换本地运行资产。对照测试默认只生成和检查，保留应用里的原文件。

## 主岛的遮蔽与几何校验

```sh
sh tools/rebuild.sh island
```

使用 [主岛 GLB](../realtime/public/assets/ocean.glb) 和 [原始几何清单](../validation/blender/inventory.json) 校验边界、法线、门、踏板和材质。用 [C++ 求交器](../tools/blender/occlusion.cpp) 为地形、列车、车门和踏板分组建立 BVH，每个接收顶点采样 64 条射线。最后逐字节对比 `occlusion.bin`。顶点顺序和 GLB 摘要必须匹配。不同编译器或导出器版本可能造成字节差异。

主岛原始 Stage 10 和 v4 工作文件未公开。`tools/blender/export.sh prepare` 需要对应原始文件及字体，`check` 和 `publish` 需要同名 Blender 工作副本。公开版可直接读取或导入 GLB，无法从该 GLB 还原原生材质节点。港口与站厅的生成不依赖这两份文件。

## 修改和测试

- 改住宅布局时编辑 [houses.json](../tools/town/houses.json)，运行 `python3 tools/town/houses.py`。每行依次为 X、Z、宽、深、层数、朝向。该表只描述附加细节的锚点，主岛建筑轮廓仍在模型中。
- 运行 `sh tools/check.sh` 执行严格构建、37 项几何与行走检查，以及穿堂、乘车和换车厢回放。记录保存在 [validation/realtime](../validation/realtime)。
- 启动 `node realtime/serve.mjs` 后另开终端，运行 `node realtime/qa/loading.mjs check01` 用 Chrome 模拟慢网，检查进度、窄屏与行走。可用 `CHROME` 指定浏览器路径，每次使用新的记录名称。
- 运行 `node realtime/qa/render.mjs tour01 60 1920` 输出 77 秒巡游视频。需要 Chrome、ffmpeg 和 ffprobe，渲染会使用 GPU 和额外磁盘空间。
