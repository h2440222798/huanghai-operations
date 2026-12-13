# 黄海校园和人物美术资源

## 校园参考

依据[青岛黄海学院公开校园景观](https://www.qdhhc.edu.cn/CampusPic.html)中的知新楼、知诚楼、知行楼、知信楼和学生公寓照片，提炼门厅、立面、楼名和屋顶的形状及配色。保留游戏地图的简化尺度和道路布局。照片仅作观察参考，未打包进游戏。门厅的帆形装饰为简化绘制。

## 角色

六款基础网格及贴图来自 [Mint 的写实角色库](https://mint.gg/free-3d-models/collection/military-and-tactical-assets/realistic)，按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。本项目为静态网格增加了骨骼和蒙皮，缩小内嵌的颜色、金属粗糙度及法线贴图。角色文件保存在 `public/models/people/`，大厅头像由对应的本地 3D 模型渲染。

| 文件 | 用途 | 原始模型 |
| --- | --- | --- |
| night.glb | 回声、敌方 | [special-forces-soldier](https://mint.gg/free-3d-models/special-forces-soldier) |
| field.glb | 友军 | [soldier-in-camouflage-uniform](https://mint.gg/free-3d-models/soldier-in-camouflage-uniform) |
| scout.glb | 疾风、友军 | [female-soldier-in-camouflage](https://mint.gg/free-3d-models/female-soldier-in-camouflage) |
| dune.glb | 余烬、敌方 | [army-soldier-in-desert-camouflage](https://mint.gg/free-3d-models/army-soldier-in-desert-camouflage) |
| arctic.glb | 潮汐、友军 | [soldier-in-snow-camouflage](https://mint.gg/free-3d-models/soldier-in-snow-camouflage) |
| pilot.glb | 星落、友军 | [helicopter-pilot](https://mint.gg/free-3d-models/helicopter-pilot) |

## 贴图

通过内置 ImageGen 工具的生成模式制作三个图集。切分和压缩为 WebP 后保存在 `public/textures/huanghai/`，游戏在加载时根据颜色图生成法线、粗糙度、金属度和夜间窗灯遮罩。

### 建筑立面

`brick.webp`、`tile.webp`、`concrete.webp`、`glass.webp`

```text
Use case: photorealistic-natural. Asset type: 3D game seamless architectural elevation texture. A square texture atlas of four borderless square quadrants for a realistic Qingdao Huanghai University campus, straight-on rectified professional architectural photography of actual materials. In EACH quadrant exactly TWO floors with TWO large window bays per floor, centered with even half-wall margins that will repeat both vertically and horizontally. Top left square: salmon red small matte brick tile piers, continuous cream limestone horizontal bands between stories, tall narrow charcoal aluminum multi-pane classroom windows slightly recessed, dusky blue glass. Top right square: warm ivory white ceramic tiled Chinese residence hall, deep inset broad white-framed windows, gray sill drip edges, barely visible cream curtains, one or two air conditioner boxes. Bottom left square: modern pale beige granite teaching block, continuous rectangular limestone grid framing dark bronze three-panel windows. Bottom right square: modern continuous blue-green tinted glass curtain wall in thin dark aluminum framing and dark teal spandrel panels. Photographic ambient occlusion, very fine mortar detail, restrained weathering and soft sky reflection on glass, evenly lit diffuse overcast day. CRITICAL: no perspective, completely flat head-on facade, no ground, no sky, no trees, no writing, no logos, no cut-off windows, no padding, no border, no dividing lines, no shadows from other buildings. Fill from very edge to edge.
```

### 地面与织物

`asphalt.webp`、`grass.webp`、`paver.webp`、`fabric.webp`

```text
Photorealistic material atlas for a realistic coastal Qingdao Chinese university game. A square 2x2 grid of exactly FOUR borderless seamless square material textures, all the same size, each quadrant is a full orthographic top-down macro scan extending to the edges, no writing or dividers. Four uniform tiling surfaces, not a landscape scene. Top left: medium graphite grey asphalt urban roadway 3 meters square, dense fine varied aggregate, subtle mottling, no markings. Top right: muted fresh rich green closely mown park lawn with small fine individual green and yellow-green blades, covering 3 meters square, no bare spots. Bottom left: closeup modern Chinese sidewalk staggered grey and pale warm beige rectangular granite paving bricks, very subtle wear and seams, horizontal running bond, 10 courses. Bottom right: muted nearly neutral cool medium gray woven ripstop fabric covering the entire quadrant, fine dense weave, no seams, no folds, intimate detail of weave for 3D character fabric. All flat albedo, no highlights, no cast shadows, no sun, 50 percent split in each dimension, each swatch naturally seamless.
```

### 树木

`round.webp`、`pine.webp`，保留透明通道。

```text
Use case: photorealistic-natural. A game-ready transparent PNG vegetation atlas, very wide 2:1 landscape image, two entire separate photoreal trees with transparent background. Exactly two trees of different species, side by side in equal square halves, with visible space between them. Left half: an airy mature Chinese scholar tree with a broad irregular rounded, layered canopy of yellow olive-green and medium green leaves, and a few branching natural gray brown limbs and a thin single narrow trunk. Right half: a coastal Chinese black pine, taller asymmetric layers of deep forest green and sage green needle clusters on woody branches, realistically windswept form, not christmas tree. Both trees seen perfectly in side elevation, fully visible from topmost leaf to base of trunk, crowns spanning most of each half and extending through upper 70% of image. Outdoor photography, diffuse daylight, extremely fine individual leaves, crisp alpha with naturally perforated silhouettes and holes between clusters. No backdrop, no ground, no shadows outside the trees, no text or scenery.
```
