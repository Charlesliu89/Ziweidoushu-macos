# Wenmo Ziwei JSON

本项目现在只保留紫微斗数排盘核心和文墨天机风格标记层，不包含前端页面、AI 解读或任何默认外部网络请求。

## 规则口径

- 排盘内核：`iztro`
- 年分界：正月初一
- 运限分界：正月初一
- 子初换日：23:00 换日
- 安星法：中州派
- 宫名：`仆役` 统一输出为 `交友宫`
- 四化：输出生年四化、自化 `↓`、向心自化 `↑`
- 流限：JSON 可包含大限、流年、流月、流日、流时
- 出生时间：默认使用钟表时间；可通过 `--time-mode trueSolar` 启用真太阳时修正

## macOS 环境

```bash
bash scripts/setup-macos.sh
source scripts/macos-env.sh
```

`setup-macos.sh` 会在本项目的 `.tools/` 下安装 macOS 本地 Node.js/npm，并按 `package-lock.json` 执行 `npm ci`。`.tools/`、`node_modules/`、`dist/`、`output/`、`private/` 都是本地目录，默认不会提交到 GitHub。

检查当前 Mac 环境、依赖、构建、lint、demo 排盘和隐私审计：

```bash
npm run doctor:macos
```

如果还没有在当前终端执行 `source scripts/macos-env.sh`，也可以直接运行：

```bash
bash scripts/doctor-macos.sh
```

## 生成命盘

```bash
npm run build
npm run generate -- --year 2000 --month 1 --day 1 --hour 0 --minute 0 --gender male --target-date 2026-01-01 --out output/demo-chart.json
```

启用真太阳时时，需要提供出生地经度；中国大陆时区可使用默认 `--timezone-offset 8`：

```bash
npm run generate -- --year 2000 --month 1 --day 1 --hour 0 --minute 0 --gender male --location "$BIRTH_LOCATION" --longitude "$BIRTH_LONGITUDE" --time-mode trueSolar --target-date 2026-01-01 --out output/demo-true-solar.json
```

输出 JSON 中：

- `input.clockTime` 保留输入的钟表时间
- `input.effectiveTime` 是实际用于排盘的时间
- `input.trueSolar` 记录经度修正、均时差和总修正分钟数
- `layers.original`、`layers.decadal`、`layers.yearly`、`layers.monthly` 分别输出原局、大限、流年、流月

如果当前环境只有 `node`、没有 `npm`，也可以在 `source scripts/macos-env.sh` 后用 Node.js 自带的脚本运行方式：

```bash
node --run build
node --run generate -- --year 2000 --month 1 --day 1 --hour 0 --minute 0 --gender male --target-date 2026-01-01 --out output/demo-chart.json
```

生成文件只写入本地 JSON，例如：

```text
output/demo-chart.json
```

`output/` 目录已加入 `.gitignore`，不要把包含真实出生资料、地点、姓名或解读记录的生成文件提交到 GitHub。

## 项目结构

```text
src/      可上传的排盘核心、序列化和文墨标记规则
scripts/  可上传的演示验证和隐私上传检查脚本
docs/     可上传的技术文档，不放真实案例
output/   本地生成命盘，默认忽略，不上传
inputs/   本地输入参数，默认忽略，不上传
private/  本地真实资料，默认忽略，不上传
exports/  本地导出结果，默认忽略，不上传
```

真实姓名、出生日期时间、出生地、经纬度、联系方式、命盘 JSON、解读记录和任何客户/案例文件，只能放在已忽略的本地目录中。上传前运行：

```bash
npm run privacy:audit
```

## 验证

```bash
npm run check
npm test
```

验证包含核心结构不变量、公开 demo 文墨标记、本地金样例对齐和隐私审计。本地金样例默认读取 `output/golden.json`；文件不存在时自动跳过，不影响公开仓库运行。四柱原始字段可用 `npm run validate:golden:strict` 单独审计。

验证样例固定为：

- 阳历：2000-01-01 00:00
- 性别：男

必须命中的文墨风格标记：

- 福德宫：左辅 `↑科`
- 官禄宫：太阴 `↓权`、文曲 `生年忌`
- 交友宫：贪狼 `生年权`、`↓权`、`来因`
- 财帛宫：天同 `↑禄`、天梁 `生年科`、`↓禄`
- 子女宫：武曲 `生年禄`
- 夫妻宫：太阳 `↓忌`
- 命宫：天机 `↓权`
