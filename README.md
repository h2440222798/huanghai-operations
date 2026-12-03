# 黄海行动 · HUANGHAI OPERATIONS

黄海行动是一款拥有十种模式的单人校园射击游戏，沿用黄海校园 3D 场景和 CF 风格的枪械手感。

- 场景：青岛黄海学院 1.2 km² 实景校园（程序化建筑 / 树木 / 水景 / 天空昼夜，`qdhh` 布局）
- 枪械：AK-47、M4A1、巴雷特、加特林、汤姆逊、火麒麟、雷神、沙鹰、USP、尼泊尔、铁锹（固定弹道 + 压枪 + 四段换弹 + 程序化枪声）
- 模式：经典 / 爆破 / 个人竞技 / 武器阶梯 / 狙击对决 / 近战对决 / 射击训练 / 生化 / 挑战 / 三角洲大战场

## 运行

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 类型检查 + 生产构建
```

需要支持 WebGL2 的桌面浏览器；进入对局后点击「开始战斗」会锁定鼠标。

## 画面：一条自建的电影级管线

游戏默认使用「流畅」画面模式，直接绘制校园和枪模，关闭动态阴影，3D 画面的像素总量上限为 1600 × 900。准星和 HUD 按窗口尺寸显示。大厅里可以切换到「电影画质」，下次打开时会记住选择。

电影画质通过 `src/game/world/three/cinematic/` 的 HDR 管线输出到画布。

```
场景（线性 HDR） ── 场景深度 ── SSAO / 大气透视 / 太阳光束 ─┐
枪模（独立深度） ────────────────────────────────────────┼─ 合成 ─ FXAA ─ 画布
场景与枪模 ──────── 多级泛光 ─────────────────────────────┘
```

| 模块 | 做了什么 |
|---|---|
| `sky.ts` | 程序化天空包含高空薄云、积云、日轮、月面纹理和星空。云层随昼夜改变照明，也会烘入环境贴图 |
| `cinematic/env.ts` | 把天空穹顶渲进 cube RT 再走 `PMREMGenerator`，IBL 里带着云和太阳方向；比原先"画一张渐变 canvas"高一个档次，玻璃和金属终于有环境反射 |
| `cinematic/post.ts` | 柔和泛光、按深度遮挡的太阳耀斑、AgX/ACES 混合色调映射、昼夜调色和 FXAA。场景与枪模共享曝光和泛光 |
| 大气透视 | 沿相机射线积分高度雾，按太阳与视线的夹角混合雾色 |
| 阴影 | PCF 阴影框覆盖玩家周边 ±185m，配合 SSAO 补充接触阴影 |

电影画质的后期从 `medium` 档启动。连续慢帧时降低内部分辨率和后期采样，连续稳定后逐步恢复。简报、暂停和结算只在进入或尺寸变化时刷新背景。

建筑的同材质箱体面、道路虚线和停车线合批绘制。太阳阴影隔帧更新，固定时刻的对局复用天空环境贴图。

## 玩家角色

在大厅选择出战角色和战术装备。作战简报里可拖动或按方向键查看全身模型。头盔、专用背具和第一人称护袖随角色变化。

| 角色 | 主动技能 | 被动技能 |
|---|---|---|
| 潮汐 | 潮壁，暂时减少所受伤害 | 击倒对手时恢复护甲 |
| 回声 | 声呐扫描，扩大雷达标记范围 | 常态雷达更远，开镜散布更小 |
| 疾风 | 疾行，暂时提升移动速度 | 换弹更快 |
| 星落 | 天坠陨星，按 F 指定前方落点，1.6 秒后对 8 米内可见的对手造成范围伤害 | 每次击倒对手减少 2 秒技能冷却 |
| 余烬 | 战地急救，持续恢复生命 | 医疗包提供更多治疗 |

星落的熔岩陨核、火焰尾迹和落点冲击波使用为本游戏编写的局部 GLSL 材质。视觉参考来自 Shadertoy 的 [Pyroclastic fireball](https://www.shadertoy.com/view/MtXSzS)、[Fire Shader](https://www.shadertoy.com/view/MdKfDh) 和[冲击波示例](https://www.shadertoy.com/view/llj3Dz)。

脉冲球造成范围伤害和击退，雾幕球让穿过雾幕的敌方射击更难命中，干扰球延后受影响目标的下一次攻击。武器阶梯、狙击和近战模式限定武器，角色技能可正常使用。

想看没有后期的版本做对比：`window.__campusApp.setCinematic(false)`（开发模式）。

## 敌人模型：从参考实现里烘出来的两台机械体

参考的那份 `几猫国产3A大作_V1.html` 里没有任何 glb / 贴图资源，敌人是运行时用代码拼出来的 `SkinnedMesh` + 骨骼。
所以这里的模型是「烘」出来的，不是拷来的：用 CDP 把参考页跑在 headless Chrome 里，遍历场景图导出顶点缓冲
（position / normal / color / skinIndex / skinWeight）、骨骼层级与逆绑定矩阵，再自己拼成 glTF 2.0 二进制。

| 资源 | 规格 | 接管的单位 |
|---|---|---|
| `public/models/saltline/hound.glb` | 5.2 万顶点、20 根骨骼、PBR 未贴图（顶点色） | `brute` 重装撕裂者 |
| `public/models/saltline/gull.glb` | 4.1 万顶点、13 根骨骼 | `drone` 浮游炮台 |

加载与动效都在 `src/game/world/arena/saltlineCreatures.ts`，`EnemyManager` 里一行分派：
`kind === 'brute' ? 'hound' : kind === 'drone' ? 'gull' : null`，其余两类（步兵 / 猎手）保留原程序化建模。
模型没加载完或 404 时自动回落到原模型，玩法不受影响。

![战场上的机械犬与四旋翼](docs/screenshots/creatures.png)

几个必须处理的地方：

- **HDR 顶点色**：原模型的顶点色峰值到 6~11，用来做自发光面板。直接搬会在这条泛光链上糊成一个光球，
  所以拆成 `color`（钳到 1）+ 自定义属性 `aGlow`（超出部分），在 `onBeforeCompile` 里累加进 `totalEmissiveRadiance`。
  注意 `emissive` 必须留黑 —— three 的 `totalEmissiveRadiance` 初值就是 emissive 本身。
- **包围盒离群点**：无人机网格里混着一段沿 +Z 拉到 9 个单位的枪口曳光，直接量包围盒会把整机缩成一个点。
  改成按「质心中位距离」剔一次离群点再量。
- **缩放基准**：地面单位按身高换算，飞行单位按旋翼跨度换算（无人机机身很扁，按身高换算会小得看不见）。
- **骨骼动画**：步行 / 小跑四足步态、旋翼旋转、云台与炮塔跟踪、近战扑咬，都是按骨骼名直接驱动的
  （`thighFL`/`shinFL`…、`rotor0`…、`gimbalYaw`、`neck`），不用动画片段。

## 十种模式

| 模式 | 目标 | 时长 | 关键规则 |
|---|---|---|---|
| 经典模式 | 团队竞技先到 40 击杀 | 6 分钟 | 阵亡 3 秒复活，3 名 AI 队友协同压点 |
| 爆破模式 | 5 回合 3 胜 | 进攻 2:10，回防 0:45 | 奇数回合安放并保护 C4，偶数回合按住 E 回防拆弹 |
| 个人竞技 | 率先 20 击杀或时间到排名第一 | 5 分钟 | 四名 AI 对手也会互相攻击，Tab 查看排行 |
| 武器阶梯 | 五阶各完成两次击杀 | 6 分钟 | 击杀推进步枪、冲锋枪、狙击枪、手枪和近战 |
| 狙击对决 | 20 击杀 | 4 分钟 | 限定狙击武器，AI 偏好远距离交火 |
| 近战对决 | 15 击杀 | 4 分钟 | 限定近战装备，对手近身攻击 |
| 射击训练场 | 击倒 20 个靶标 | 2 分钟 | 靶标会复位，备用弹药与战术装备不限 |
| 生化模式 | 存活 4 分钟 | 4 分钟 | 单条命，血量归零即被感染；每 55 秒刷一只强化母体 |
| 挑战模式 | 清空 30 波 | — | 沿用原守卫战配比，每 10 波 BOSS，波间 6 秒补给 |
| 三角洲大战场 | 三点据点征服 | 8 分钟 | A/B/C 三点，双方各 300 票；占点持续扣票，击杀 -2 票，阵亡 -3 票 |

所有模式共享同一套战斗内核：CF 弹道表、护甲穿透、爆头倍率、连杀播报、医疗包 / 护甲 / 弹药掉落、脱战 8 秒回血。

## 操作

| 按键 | 功能 |
|---|---|
| WASD / Shift / Space | 移动 / 冲刺 / 跳跃（支持四段跳与滑翔） |
| 左键 / 右键 | 射击 / 开镜（狙击、部分步枪） |
| R / 1 / 2 / 3 / Q / 滚轮 | 换弹 / 主武器 / 副武器 / 近战 / 上一把 / 循环切枪 |
| C | 按住蹲伏，降低移动速度与散布 |
| F / 4 | 释放角色技能 / 投掷战术装备 |
| Tab | 按住查看战绩 |
| E | 爆破模式安放或拆除 C4 |
| Esc | 暂停（释放指针） |

## 创意工坊

本作已接入 VibeHub 创意工坊（Mod API v1）。玩家可以用 Mod 新增武器、微调数值、换 HUD 配色、
订阅对局事件与弹提示，完整约定见 [WORKSHOP.md](./WORKSHOP.md)，能力目录见
[WORKSHOP_CAPABILITIES.json](./WORKSHOP_CAPABILITIES.json)。

- 公共入口：`window.HuangHai`，每个 Mod 用 `HuangHai.forMod(id)` 绑定身份
- 启动顺序：`index.html` 先加载官方 Loader → `main.ts` 建立 API → 等 `beforeStart`
  → 挂载游戏 → `markGameReady()` → 等 `afterStart`
- 联机策略：`mods-disabled`（本作目前是纯单人）

## 目录结构

```
src/
├─ game/
│  ├─ match.ts          对局引擎：玩家状态、武器、模式状态机、HUD 数据、结算
│  ├─ arena.ts          校园可行走区域 → EnemyManager 需要的战场接口（刷怪 / 碰撞 / 选址）
│  ├─ markers.ts        爆破点 / 据点的地面光圈、光柱、中文悬浮牌、C4 实体、爆炸波
│  ├─ squad.ts          AI 队友小队（推进据点、点射敌人，击杀不计入玩家）
│  ├─ waves.ts          挑战模式 30 波配比 + 各模式敌人称呼 + 掉落概率
│  ├─ meta.ts           模式元数据（首页 / 简报面板共用）
│  ├─ types.ts          HUD / 结算 / 雷达的数据契约
│  ├─ mods/             创意工坊：API 组装、武器注册、数值系数、主题、事件总线、诊断
│  └─ world/
│     ├─ three/         原校园场景（campus / 建筑 / 天空 / 水面 / 知新楼 / 第一人称控制器）
│     ├─ cf/            CF 枪械表 / 弹道数学 / 第一人称枪模 / 程序化枪声
│     └─ arena/         敌军 AI、命中特效、敌兵规格（从 starbattle 裁剪）、烘焙模型加载与骨骼动效
├─ components/
│  ├─ GameHud.vue       准星 / 血甲 / 弹药 / 计分 / 雷达 / 爆破倒计时 / 据点面板 / 击杀播报
│  └─ ModeIcon.vue      模式图标
├─ views/
│  ├─ HomeView.vue      大厅：模式选择、配枪、灵敏度
│  └─ GameView.vue      战场：挂载 CampusApp、简报 / 暂停 / 结算遮罩
└─ stores/game.ts       配枪、上次模式、灵敏度（localStorage 持久化）
```

## 关键实现说明

**场景复用**：`CampusApp.startMatch(mode, callbacks, loadout)` 会切到第一人称、收起小地图、把漫游速度压到射击区间（`speedScale = 0.42`），并实例化 `MatchEngine`；渲染循环里先画校园再叠第一人称枪模。

**模式隔离**：所有模式共用一个 `MatchEngine`，按 `mode` 分派 `updateClassic / updateBomb / updateBio / updateChallenge / updateDelta`。回合过场用引擎时间驱动（`bombGate`），不依赖 `setTimeout`，所以暂停、快进、重开都不会串场。

**目标点选址**：`ArenaField.findOpenArea()` 从期望坐标向外螺旋搜索不被建筑碰撞体覆盖的空地，所以 A/B 包点、A/B/C 据点会自适应校园建筑布局，不会卡进楼里。

**雷达**：HUD 拿到的是一组世界坐标 + 玩家坐标 / 朝向，按 `dot(rel, right)`、`-dot(rel, forward)` 投影成朝向朝上的圆形雷达；超出 130m 的目标贴边显示。

**AI 队友**：只做「向目标点推进 + 45m 内点射」，靠圆形碰撞推离绕建筑。队友伤害单独记账，击杀不会算到玩家头上。

## 调参入口

| 想改什么 | 文件 |
|---|---|
| 模式数值（击杀目标、回合数、存活时长、票数） | `src/game/match.ts` 顶部常量 |
| 波次配比 / 敌人称呼 / 掉落概率 | `src/game/waves.ts` |
| 各模式刷怪节奏 | `match.ts` 的 `updateClassic / updateBomb / updateBio / updateDelta` |
| 枪械数值 / 弹道 / 皮肤 | `src/game/world/cf/weapons.ts` |
| 散布 / 伤害衰减 / 连杀 | `src/game/world/cf/math.ts` |
| 枪模动画 / 枪声音色 | `src/game/world/cf/viewmodel.ts` / `audio.ts` |
| 据点光圈与标签 | `src/game/markers.ts` |
| HUD 布局与配色 | `src/components/GameHud.vue` |
| 天空 / 云 / 昼夜配色 | `src/game/world/three/sky.ts` + `campus.ts` 的 `PALETTE` |
| 曝光 / 泛光 / 调色 / 雾 | `campus.ts` 的 `grade` + `cinematic/post.ts` |
| 画质档位与采样数 | `cinematic/post.ts` 的 `QUALITY_SETTINGS` |

## 开发调试

开发模式下控制台可直接操作当前对局：

```js
window.__match.debugState          // 模式、阶段、计时、敌人数、比分
window.__match.objectivePoints     // 爆破点 / 据点坐标
window.__match.teleportTo(x, z)    // 把玩家送到坐标
window.__match.debugFinish(true)   // 直接结算，验收结算面板
window.__match.enemyManager.clear()// 清场，验证波次推进
```

工坊 API 在开发模式下同样可用，可手动模拟一次 Mod 注册：

```js
const mod = window.HuangHai.forMod('dev.test')
mod.registerWeapon({ id: 'dev.test', name: 'DEV', slot: 'primary', damage: 50 })
mod.patchBalance({ enemyHealth: 0.5 })
mod.notice('dev mod loaded')
window.HuangHai.getErrors()        // 注册失败 / 回调报错
```
