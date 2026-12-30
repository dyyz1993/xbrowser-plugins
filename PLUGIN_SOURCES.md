# 插件来源与许可

核对日期为 2026-12-27。基于 [b14c21c](https://github.com/dyyz1993/xbrowser-plugins/commit/b14c21c6336a927d9fa058421a054da7b5d4a803) 的提交历史，按当前工作区的 `plugins/*/package.json` 统计 118 个插件。市场模板和已移除目录不计入总数。

XBrowser 团队维护这批插件，其中包含项目内开发的功能、早期项目迁入的插件以及基于 [OpenCLI](https://github.com/jackwener/OpenCLI) 的适配。下面记录代码进入仓库的路径。维护者、提交者和原始著作权人可能不同。

| 进入仓库时的记录 | 插件数 | 当前命令数 | 当前包声明 |
| --- | ---: | ---: | --- |
| OpenCLI 迁入时已有命令 | 20 | 45 | `(MIT AND Apache-2.0)` |
| OpenCLI 迁入时仅有站点框架 | 16 | 30 | `(MIT AND Apache-2.0)` |
| 从早期项目 mpage 迁入 | 3 | 23 | `MIT` |
| 由 XBrowser 内置命令拆出 | 5 | 5 | `MIT` |
| 其他仓库记录，未确认更早来源 | 74 | 314 | `MIT` |
| 合计 | 118 | 417 | 逐包核对 |

## 如何读这份清单

- [XBrowser 原始提交](https://github.com/dyyz1993/xbrowser/commit/d826cf24567d6445191069ecd66c28c81da05853) 和本仓库的 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 是同一次迁移。提交标题写了 57 个适配器，实际新增了 53 组 `index.ts` 和 `package.json`，其中 17 个目录已移除。剩下 36 个目录中，20 个当时有命令处理函数，16 个当时只有站点框架。两仓库对应的初始入口文件内容一致。
- 例如 `npm` 的 `search`、`package`、`downloads` 随 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 一起迁入，另三条命令见 [da9298d](https://github.com/dyyz1993/xbrowser-plugins/commit/da9298dca56de06350b8fbe9f30d6088211bb3ee)。`kimi` 只有框架随批次迁入，首个 `chat` 实现见 [4195bca](https://github.com/dyyz1993/xbrowser-plugins/commit/4195bca96b5e5e4dec17db7e6e24c35392c85899)。
- 这 36 个插件保留上游的 Apache-2.0 许可和署名，XBrowser 自有贡献采用 MIT。具体范围见各包的 `LICENSE` 和 `NOTICE`。上游授权文本核对自 [@jackwener/opencli 1.8.4](https://www.npmjs.com/package/@jackwener/opencli/v/1.8.4) 随包的 `LICENSE`。迁移提交未指明上游精确版本，不能据此把该版本当作移植基线。
- 其余 82 个插件当前声明 MIT。该声明不能单独证明代码均从零编写。发现其他上游来源时，请补充原始链接、版本或提交、适用文件与许可，保留原始署名并注明本项目的改动。
- 复查可用 `git show 897eb4e:plugins/npm/index.ts` 和 `git show 897eb4e:plugins/kimi/index.ts` 对照。其他目录可以用 `git log --reverse --diff-filter=A -- plugins/<名称>/index.ts` 查找入口首次出现的提交。

## OpenCLI 迁入时已有命令

初次迁入即有可识别的命令和处理函数。这一组当时共 42 条命令。后续在仓库中继续修改，其中 `npm` 另增了 3 条命令。

| 插件 | 迁入时的命令 | 提交 |
| --- | --- | --- |
| [`apple-podcasts`](plugins/apple-podcasts) | `search`、`top` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`arxiv`](plugins/arxiv) | `search`、`paper`、`recent` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`bbc`](plugins/bbc) | `news` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`dianping`](plugins/dianping) | `search` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`dictionary`](plugins/dictionary) | `search`、`synonyms`、`examples` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`douban`](plugins/douban) | `search` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`github-trending`](plugins/github-trending) | `repos` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`google-scholar`](plugins/google-scholar) | `search` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`hackernews`](plugins/hackernews) | `top`、`new`、`best`、`ask`、`show`、`jobs`、`search`、`read` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`hf`](plugins/hf) | `models`、`datasets` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`homebrew`](plugins/homebrew) | `formula`、`cask` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`npm`](plugins/npm) | `search`、`package`、`downloads` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`smzdm`](plugins/smzdm) | `hot` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`ths`](plugins/ths) | `hot-rank` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`tieba`](plugins/tieba) | `hot` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`weread`](plugins/weread) | `search` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`wikidata`](plugins/wikidata) | `search`、`entity` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`wikipedia`](plugins/wikipedia) | `search`、`summary`、`page`、`random`、`trending` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`xueqiu`](plugins/xueqiu) | `quote`、`hot` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |
| [`yahoo-finance`](plugins/yahoo-finance) | `quote` | [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) |

## OpenCLI 迁入时仅有站点框架

初次提交只注册了站点并留有待办注释。表中给出后来首次注册命令的提交。仅凭实现时间和提交者，无法断定后续代码是否另有参考来源。

| 插件 | 首批命令 | 首次实现日期 | 实现提交 |
| --- | --- | --- | --- |
| [`bloomberg`](plugins/bloomberg) | `search` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`booking`](plugins/booking) | `search` | 2026-08-31 | [068e371](https://github.com/dyyz1993/xbrowser-plugins/commit/068e3714704d2e3f55575feb682c5636801f8a24) |
| [`boss`](plugins/boss) | `search`、`detail` | 2026-10-17 | [3947dab](https://github.com/dyyz1993/xbrowser-plugins/commit/3947dab5f364e39317d670b5c7fb1e2f4073a873) |
| [`confluence`](plugins/confluence) | `pages`、`search` | 2026-10-17 | [a72da9d](https://github.com/dyyz1993/xbrowser-plugins/commit/a72da9d090c91905e85262b926f66bac8ec15d07) |
| [`ctrip`](plugins/ctrip) | `search` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`eastmoney`](plugins/eastmoney) | `stock`、`news` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`imdb`](plugins/imdb) | `search`、`detail` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`jira`](plugins/jira) | `issues`、`issue` | 2026-10-17 | [a72da9d](https://github.com/dyyz1993/xbrowser-plugins/commit/a72da9d090c91905e85262b926f66bac8ec15d07) |
| [`kimi`](plugins/kimi) | `chat` | 2026-08-31 | [4195bca](https://github.com/dyyz1993/xbrowser-plugins/commit/4195bca96b5e5e4dec17db7e6e24c35392c85899) |
| [`pixiv`](plugins/pixiv) | `search`、`trending` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`reuters`](plugins/reuters) | `search` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`spotify`](plugins/spotify) | `search` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`substack`](plugins/substack) | `search` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`tdx`](plugins/tdx) | `quote` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`v2ex`](plugins/v2ex) | `hot`、`latest` | 2026-06-30 | [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) |
| [`youtube`](plugins/youtube) | `search` | 2026-08-31 | [b802e42](https://github.com/dyyz1993/xbrowser-plugins/commit/b802e425d322a331a28d9a084837eca9ab022474) |

## 从早期项目 mpage 迁入

[早期迁移记录](https://github.com/dyyz1993/xbrowser/blob/6ded30d9bed196fa3b184f1247efd3298ee1247d/docs/plugin-migration.md) 共列出 4 个插件。`web-automation` 已不在本次清单中。

| 插件 | 入口首次出现日期 | 提交 |
| --- | --- | --- |
| [`baidu`](plugins/baidu) | 2026-05-05 | [3b9c9d6](https://github.com/dyyz1993/xbrowser-plugins/commit/3b9c9d68112ad77f91728844b7521936d67af258) |
| [`douyin`](plugins/douyin) | 2026-05-05 | [3b9c9d6](https://github.com/dyyz1993/xbrowser-plugins/commit/3b9c9d68112ad77f91728844b7521936d67af258) |
| [`github`](plugins/github) | 2026-05-05 | [3b9c9d6](https://github.com/dyyz1993/xbrowser-plugins/commit/3b9c9d68112ad77f91728844b7521936d67af258) |

## 由 XBrowser 内置命令拆出

拆分提交把原有功能整理进 5 个独立插件目录。该提交还提到把 geo-analysis 并入 ai-search。现在单独的 `geo-analysis` 目录有另一条历史记录，以下按实际目录统计。

| 插件 | 入口首次出现日期 | 提交 |
| --- | --- | --- |
| [`ai-search`](plugins/ai-search) | 2026-05-23 | [6e4b944](https://github.com/dyyz1993/xbrowser-plugins/commit/6e4b9447e603510f9fbcb359867056249bfdb312) |
| [`assert`](plugins/assert) | 2026-05-23 | [6e4b944](https://github.com/dyyz1993/xbrowser-plugins/commit/6e4b9447e603510f9fbcb359867056249bfdb312) |
| [`diff`](plugins/diff) | 2026-05-23 | [6e4b944](https://github.com/dyyz1993/xbrowser-plugins/commit/6e4b9447e603510f9fbcb359867056249bfdb312) |
| [`image`](plugins/image) | 2026-05-23 | [6e4b944](https://github.com/dyyz1993/xbrowser-plugins/commit/6e4b9447e603510f9fbcb359867056249bfdb312) |
| [`testsuite`](plugins/testsuite) | 2026-05-23 | [6e4b944](https://github.com/dyyz1993/xbrowser-plugins/commit/6e4b9447e603510f9fbcb359867056249bfdb312) |

## 其他仓库记录，未确认更早来源

表中记录当前入口路径最早可见的新增提交，涵盖新增、重写和独立演进的插件。没有足够证据为这一组作统一的原创或第三方来源判断。

| 插件 | 入口首次出现日期 | 提交 |
| --- | --- | --- |
| [`1688`](plugins/1688) | 2026-05-17 | [fbcc328](https://github.com/dyyz1993/xbrowser-plugins/commit/fbcc32865a48b72afb4da58b50c232464308fc7c) |
| [`51cto`](plugins/51cto) | 2026-09-12 | [c35a6c1](https://github.com/dyyz1993/xbrowser-plugins/commit/c35a6c1261909b92ec79c4e6bf43464d6fd30c44) |
| [`58pic`](plugins/58pic) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`699pic`](plugins/699pic) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`9gag`](plugins/9gag) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`artstation`](plugins/artstation) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`backlink-auto`](plugins/backlink-auto) | 2026-05-20 | [1375c84](https://github.com/dyyz1993/xbrowser-plugins/commit/1375c840f1c2e903e7f97e51f40e47cf4ca5ce58) |
| [`behance`](plugins/behance) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`bilibili`](plugins/bilibili) | 2026-06-14 | [3bbacf6](https://github.com/dyyz1993/xbrowser-plugins/commit/3bbacf6c430df4cc19485d676b0b5fd6d3945211) |
| [`bing`](plugins/bing) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`blogger`](plugins/blogger) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`chatgpt`](plugins/chatgpt) | 2026-05-17 | [fbcc328](https://github.com/dyyz1993/xbrowser-plugins/commit/fbcc32865a48b72afb4da58b50c232464308fc7c) |
| [`chrome-bridge`](plugins/chrome-bridge) | 2026-08-30 | [97b32a3](https://github.com/dyyz1993/xbrowser-plugins/commit/97b32a334cbf21a2cf5ed742ab09be6adb2f9ded) |
| [`claude`](plugins/claude) | 2026-05-17 | [fbcc328](https://github.com/dyyz1993/xbrowser-plugins/commit/fbcc32865a48b72afb4da58b50c232464308fc7c) |
| [`cmf-seats`](plugins/cmf-seats) | 2026-05-20 | [443cc6a](https://github.com/dyyz1993/xbrowser-plugins/commit/443cc6ab9f915724a6160181d5f70f791cf3b8a7) |
| [`cnblogs`](plugins/cnblogs) | 2026-09-11 | [28af7e7](https://github.com/dyyz1993/xbrowser-plugins/commit/28af7e7e5019865778b2889c75ee20fcd9dfe149) |
| [`content`](plugins/content) | 2026-09-10 | [844543f](https://github.com/dyyz1993/xbrowser-plugins/commit/844543fc46bc714c411dbb1bb7dea069e6434faa) |
| [`csdn`](plugins/csdn) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`ctrip-review`](plugins/ctrip-review) | 2026-06-10 | [e7eca72](https://github.com/dyyz1993/xbrowser-plugins/commit/e7eca72ca13f085be90eda303fc99fc3326da7d1) |
| [`deepseek`](plugins/deepseek) | 2026-05-14 | [c12ce02](https://github.com/dyyz1993/xbrowser-plugins/commit/c12ce02f911ba8e0572da42f797e8699e89bb438) |
| [`deviantart`](plugins/deviantart) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`devto`](plugins/devto) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`doubao`](plugins/doubao) | 2026-05-14 | [c12ce02](https://github.com/dyyz1993/xbrowser-plugins/commit/c12ce02f911ba8e0572da42f797e8699e89bb438) |
| [`dribbble`](plugins/dribbble) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`duitang`](plugins/duitang) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`facebook`](plugins/facebook) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`flickr`](plugins/flickr) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`freepik`](plugins/freepik) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`gemini`](plugins/gemini) | 2026-06-09 | [07ee378](https://github.com/dyyz1993/xbrowser-plugins/commit/07ee3787b125c429829788cfd27ab4aae8648208) |
| [`geo-analysis`](plugins/geo-analysis) | 2026-05-20 | [443cc6a](https://github.com/dyyz1993/xbrowser-plugins/commit/443cc6ab9f915724a6160181d5f70f791cf3b8a7) |
| [`gettyimages`](plugins/gettyimages) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`goofish`](plugins/goofish) | 2026-08-10 | [dbc2f05](https://github.com/dyyz1993/xbrowser-plugins/commit/dbc2f054153eefe1d0072ce63a4cde9653b04434) |
| [`google`](plugins/google) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`hashnode`](plugins/hashnode) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`huaban`](plugins/huaban) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`imgur`](plugins/imgur) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`instagram`](plugins/instagram) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`jd`](plugins/jd) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`juejin`](plugins/juejin) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`liepin`](plugins/liepin) | 2026-11-02 | [f81a5de](https://github.com/dyyz1993/xbrowser-plugins/commit/f81a5de44da31e8017ef88afeb058e43f0d57c9f) |
| [`login-bridge`](plugins/login-bridge) | 2026-08-28 | [c185372](https://github.com/dyyz1993/xbrowser-plugins/commit/c1853724d7ee57392fc8d7715edaae440c46233b) |
| [`login-state`](plugins/login-state) | 2026-11-21 | [4844720](https://github.com/dyyz1993/xbrowser-plugins/commit/4844720c3d783d5969dcadc0a40c3bcc7995c88c) |
| [`marketplace`](plugins/marketplace) | 2026-10-19 | [8a5bb77](https://github.com/dyyz1993/xbrowser-plugins/commit/8a5bb770459d01fc35adebfecf87fed36733e7f1) |
| [`medium`](plugins/medium) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`mureka`](plugins/mureka) | 2026-05-19 | [2c8517e](https://github.com/dyyz1993/xbrowser-plugins/commit/2c8517e5963363a35d7793c5c70be17d949a3e16) |
| [`oschina`](plugins/oschina) | 2026-09-12 | [c35a6c1](https://github.com/dyyz1993/xbrowser-plugins/commit/c35a6c1261909b92ec79c4e6bf43464d6fd30c44) |
| [`p500px`](plugins/p500px) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`pexels`](plugins/pexels) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`pinterest`](plugins/pinterest) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`pixabay`](plugins/pixabay) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`producthunt`](plugins/producthunt) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`qianwen`](plugins/qianwen) | 2026-05-18 | [d3df67c](https://github.com/dyyz1993/xbrowser-plugins/commit/d3df67c89dd3c94eb3209a51cbcc832b43503e27) |
| [`quanjing`](plugins/quanjing) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`quora`](plugins/quora) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`qwen`](plugins/qwen) | 2026-05-24 | [c921bbd](https://github.com/dyyz1993/xbrowser-plugins/commit/c921bbdd02fcc7ce9c63ce4d090da62f22526b3b) |
| [`reddit`](plugins/reddit) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`segmentfault`](plugins/segmentfault) | 2026-09-11 | [28af7e7](https://github.com/dyyz1993/xbrowser-plugins/commit/28af7e7e5019865778b2889c75ee20fcd9dfe149) |
| [`seo`](plugins/seo) | 2026-05-14 | [c12ce02](https://github.com/dyyz1993/xbrowser-plugins/commit/c12ce02f911ba8e0572da42f797e8699e89bb438) |
| [`shutterstock`](plugins/shutterstock) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`stats`](plugins/stats) | 2026-06-04 | [af005e8](https://github.com/dyyz1993/xbrowser-plugins/commit/af005e8b8647dce397f8c845e34118ec1e959863) |
| [`steam`](plugins/steam) | 2026-05-18 | [19f049a](https://github.com/dyyz1993/xbrowser-plugins/commit/19f049ae2bba704e15b2083d952b8c78b95fc0e2) |
| [`summarize`](plugins/summarize) | 2026-10-20 | [b7275e1](https://github.com/dyyz1993/xbrowser-plugins/commit/b7275e14df10c2af9ad6a48c4855bacfa5f1693a) |
| [`suno`](plugins/suno) | 2026-05-18 | [5953eed](https://github.com/dyyz1993/xbrowser-plugins/commit/5953eed41e105de06152b1e63f0bfa5c68e7253f) |
| [`taobao`](plugins/taobao) | 2026-05-07 | [531f4ee](https://github.com/dyyz1993/xbrowser-plugins/commit/531f4ee90372ccd2584fb42d13466e9c81602897) |
| [`tumblr`](plugins/tumblr) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`twitter`](plugins/twitter) | 2026-05-07 | [531f4ee](https://github.com/dyyz1993/xbrowser-plugins/commit/531f4ee90372ccd2584fb42d13466e9c81602897) |
| [`udio`](plugins/udio) | 2026-05-19 | [2c8517e](https://github.com/dyyz1993/xbrowser-plugins/commit/2c8517e5963363a35d7793c5c70be17d949a3e16) |
| [`unsplash`](plugins/unsplash) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`wanx`](plugins/wanx) | 2026-05-24 | [8a7d0ce](https://github.com/dyyz1993/xbrowser-plugins/commit/8a7d0ce689fa39a29ba2eeb04804aa3f3c0cb7a7) |
| [`weibo`](plugins/weibo) | 2026-05-15 | [43cabe7](https://github.com/dyyz1993/xbrowser-plugins/commit/43cabe75eaa7791531f24e29c5ada9c0d1ebd53e) |
| [`wordpress`](plugins/wordpress) | 2026-05-06 | [cb57df0](https://github.com/dyyz1993/xbrowser-plugins/commit/cb57df0e9b8e1647706c1ca1b7b78b0c15b0578c) |
| [`xiaohongshu`](plugins/xiaohongshu) | 2026-05-10 | [ac39ca4](https://github.com/dyyz1993/xbrowser-plugins/commit/ac39ca4706e63f31ed9b2e8a0cd3aa0033ec1f37) |
| [`yuanbao`](plugins/yuanbao) | 2026-05-18 | [d3df67c](https://github.com/dyyz1993/xbrowser-plugins/commit/d3df67c89dd3c94eb3209a51cbcc832b43503e27) |
| [`zhihu`](plugins/zhihu) | 2026-05-07 | [531f4ee](https://github.com/dyyz1993/xbrowser-plugins/commit/531f4ee90372ccd2584fb42d13466e9c81602897) |
