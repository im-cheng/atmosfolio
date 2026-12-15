# Atmosfolio

*A collection of editorial and atmospheric websites.*

在 Atmosfolio，我用 **Editorial Atmospheric Web Design** 把杂志的版式设计与场景叙事结合起来。先从内容里选一个贯穿全页的场景，定下色调和画面质感，再用字号对比、栏宽和留白安排阅读节奏。

比如《潮汐来信》，我把刊名放在开阔的天空里，用前景的浪花轻轻盖住信纸下沿。读到页脚，海面只剩一道缓缓涨落的浅浪，给最后一封信留一点余韵。

## 01　潮汐来信 · Tideline

> 沿着海岸，寄给远方的你三封信。

**[在线体验《潮汐来信》 ↗][tideline-live]**

[![《潮汐来信》夏日特辑封面，灯塔立在岬角上，蓝白浪花掩住了信纸下沿](./previews/tideline.jpg)][tideline-live]

[tideline-live]: https://atmosfolio-tideline.vercel.app/

《潮汐来信》是一本虚构的海岸季刊。夏日特辑从六月的岬角出发，经过七月的渡口，最后停在八月退潮后的岩池边。

在封面用左右箭头挑一封信，邮票会随信更换。打开右上角的「海浪声」，再点「拆开来信」。读到第三封时，试着在「潮池拾遗」里找一找那片蓝玻璃。

### 设计手记

- **纸与海**　插图由 AI 模拟蓝晒与木刻版画的质感。封面用同一幅画裁出前景，让浪花盖过信纸。到了页脚，只有浅水和白沫在动，贝壳留在原地。
- **字与信**　汇文明朝体排刊名，朱雀仿宋排正文，Cormorant Garamond 排英文和期号。每封信把日期和天气留在末尾，像写信人的落款。
- **声音**　浏览器用 Web Audio API 合成两层浪声。远处的涌浪与近处的浪花各有节奏，默认静音。

[浏览作品源码](./tideline/) · [查看排版样式](./tideline/style.css) · [查看海浪动画](./tideline/assets/surf.svg)

## 本地预览

下载或克隆仓库后，用浏览器打开 `tideline/index.html` 即可。页面使用原生 HTML、CSS 和 JavaScript，图片和字体随作品保存，无需安装依赖或构建。

字体许可文件收录在 [tideline/assets](./tideline/assets/) 中。
