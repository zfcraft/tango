# 单词帖 · tango

《大家的日本语 初级II（第 26–50 课）》的纯静态学习站：单词卡、例句、会话、短文朗读与听写练习。

- 桌面版：`index.html`
- 手机版：`mobile.html`
- 线上地址：<https://zfcraft.github.io/tango/> ｜ 手机版 <https://zfcraft.github.io/tango/mobile.html>

没有构建步骤、没有后端、没有依赖包，所有路径都是相对路径，把整个目录丢到任意静态托管即可运行。

---

## 目录结构

```
tango/
├── index.html          桌面版（样式与脚本内联）
├── mobile.html         手机版（样式与脚本内联）
├── vocab.js            单词表 L26–L50（两端共用）
├── content.js          课文文本 window.LESSON_TEXT（例句/会话/短文/对应音频路径，两端共用）
├── sw.js               Service Worker：壳预缓存 + 音频离线缓存
├── manifest.webmanifest / manifest-mobile.webmanifest  可安装到主屏的应用清单
├── icons/              应用图标（192 / 512 / apple-touch-icon）
├── audio/
│   ├── k1/             单词发音 858 条（mnn_<hash>.mp3）
│   ├── k2/             后补的缺失单词发音 185 条
│   ├── text/           例句/会话原声逐句切分 645 条：{课}-{ex|dlg}-{序号}.mp3
│   └── reading/        短文神经语音逐句 16 条：30-01.mp3 … 30-16.mp3
├── phone-access-qr.png 手机访问二维码
└── .gitignore
```

## 技术要点

- 纯 HTML/CSS/JS，无框架、无打包器，浏览器直接打开或静态服务器托管。
- 发音优先播放预置 mp3，文件缺失或播放失败时回退浏览器 `speechSynthesis`（TTS）。
- 播放交互：点任意一句只播这一句，再点一下停止或切到别的句子；右上角圆形按钮从头连播全部（例句/会话/短文页签一致）；播放中当前句自动滚动到视野舒适区。
- 偏好保存在 `localStorage`：手机版记 `settings`（语速/重复遍数/只考 key 词等）与上次课次（键 `tango.mobile.v1`）；语音选择两端都用 `VOICE_KEY`。
- 听写基于 `ended` 事件驱动，锁屏/切后台仍继续。
- `vocab.js` 与 `content.js` 都以 `<script>` 直接引入，两端共用同一份数据。
- **离线能力（PWA）**：页面注册 `sw.js`，三种策略——
  - 页面 / JS / manifest：网络优先，成功后回写缓存，断网回退缓存；
  - 音频（`/audio/`）：首次请求整段缓存，之后按 `Range` 切片返回 206，离线也能点句朗读、连播；
  - 图标等图片：缓存优先。
  - 首次联网打开一次后，应用壳即可离线启动；音频**听过一遍的**离线可播，没听过的离线会请求失败并回退系统 TTS。
  - Service Worker 只在 HTTPS 或 `localhost` 生效；线上 GitHub Pages 是 HTTPS，本地请用 `http://localhost:8765`（用局域网 IP 的 `http://192.168.x.x` 调试时不会注册，属正常，不影响在线功能）。

---

## 部署方式

### 1. GitHub Pages（当前线上）

仓库 `zfcraft/tango` 的 `main` 分支根目录直接发布：

1. 仓库 **Settings → Pages**：`Source` 选 `Deploy from a branch`，`Branch` 选 `main`、目录 `/ (root)`，保存。
2. 把改动推到 `main`：

   ```bash
   git add -A
   git commit -m "说明这次改了什么"
   git push origin main
   ```

3. 等 Pages 自动构建（一般 1–2 分钟，Actions 页可看进度），访问上面的线上地址确认。GitHub Pages 有约 10 分钟缓存，看不到更新时强刷（电脑 Ctrl+F5，手机关掉标签页重开）。
4. 手机端离线使用：用手机浏览器打开 <https://zfcraft.github.io/tango/mobile.html> 一次，等页面加载完；之后浏览器菜单选“添加到主屏幕”，从桌面图标进入即可全屏启动，并在断网时继续使用已加载的内容和听过的音频。

### 2. 本地预览

在项目根目录起一个静态服务（不要用 `file://` 直接双击打开，音频与 `localStorage` 行为会和线上不一致）：

```bash
# 电脑本机访问 http://localhost:8765/mobile.html
python -m http.server 8765

# 想让同一局域网的手机访问，绑定所有网卡并放行防火墙 8765 端口
python -m http.server 8765 --bind 0.0.0.0
# 手机浏览器打开 http://<电脑局域网 IP>:8765/mobile.html
```

### 3. 其他静态托管

没有服务端依赖，Nginx、对象存储、Cloudflare Pages 等均可，上传整个目录并保持相对目录结构即可。

### 回滚

```bash
git log --oneline            # 找到要回退到的提交
git revert <commit>          # 推荐：生成一个反向提交，保留历史
# 或本地临时回到旧版本：
git checkout <commit> -- index.html mobile.html content.js
```

---

## 内容更新流程

改完任何内容，先本地打开两端各点一遍，再提交推送。`vocab.js` 与 `content.js` 两端共用，改一次两边同时生效。

### 1. 修改单词表

词表在 `vocab.js`，25 课共 1141 词，按 `L26` … `L50` 定义，每项字段：

| 字段 | 含义 | 示例 |
| --- | --- | --- |
| `k` | 单词/汉字写法 | `見ます、診ます` |
| `r` | 假名读音 | `みます` |
| `p` | 词性（中文简写） | `动` |
| `d` | 动词分类等细分 | `动词II` |
| `m` | 中文释义 | `诊察` |
| `key` | 是否重点词（听写“只考重点词”用） | `1` |
| `a` | 发音音频相对路径 | `audio/k1/mnn_1b3eed16f9ac73be.mp3` |
| `ac` | 声调核位置 | `1` |

> 词表只有 `vocab.js` 一份，桌面版与手机版都直接加载它；不用再改 `index.html`。

- 新增单词发音：把 mp3 放到 `audio/k1/`（或 `audio/k2/`），文件名 `mnn_<hash>.mp3`，词条 `a` 指向它；没有音频时词条 `a` 留空，页面会回退 TTS。
- 改完用浏览器控制台确认无报错，听写页单词数与发音正常。

### 2. 修改例句 / 会话 / 短文文本

数据都在 `content.js` 的 `window.LESSON_TEXT`，按课号索引（字符串 `"26"` … `"50"`），每课结构：

```js
LESSON_TEXT["30"] = {
  theme: "……",                         // 本课主题（可选，显示在会话标题旁）
  examples: [ { ja: "駅の新しいトイレおもしろいですね", kana: "えき の あたらしい トイレ おもしろい です ね", zh: "车站新建的洗手间很有意思吧。" } ],
  dialogue: [ { who: "米勒", ja: "こんにちは", kana: "こんにちは", zh: "你好。" } ],
  examplesAudio: [ "audio/text/30-ex-01.mp3", … ],   // 与 examples 按序号一一对应
  dialogueAudio: [ "audio/text/30-dlg-01.mp3", … ],  // 与 dialogue 按序号一一对应
  reading: {
    title: "夢で見たうち",
    ja: "……",                          // 全文，页面按句（。！？）自动切分
    zh: "……",                          // 全文中文翻译
    audio: [ "audio/reading/30-01.mp3", … ]          // 与切分后的句子按序号一一对应，可省略（回退 TTS）
  }
};
```

- 只用改文本、不动音频时，保持句数一致，只替换 `ja` / `kana` / `zh` 即可。
- **增删句子必须同步处理音频数组**：`examplesAudio` / `dialogueAudio` / `reading.audio` 与句子按序号索引，错位会导致句子和声音对不上。增删后要么重新切分音频并重排路径，要么把对应位置留空/截短让该句回退 TTS。
- 文本必须是 UTF-8，中文写简体，日文保留原文；`ja` 不带假名注音，`kana` 单独放全假名读音。
- 短文没有固定条数，但 `readingParts()` 按句末标点切分，`reading.audio[i]` 对应第 i 句，顺序必须一致。

### 3. 新增一课短文

1. 在 `content.js` 找到该课对象，补上 `reading: { title, ja, zh }`。
2. 用神经语音逐句生成 mp3，放到 `audio/reading/`，命名 `{课号}-{两位序号}.mp3`（如 `31-01.mp3`）：

   ```bash
   pip install edge-tts
   edge-tts --voice ja-JP-NanamiNeural --text "一句原文" --write-media audio/reading/31-01.mp3
   ```

   句子切分规则与页面一致（按 `。`、`！`、`？` 断句，逐句导出），保证 `audio` 数组顺序和句子顺序相同。
3. 在 `reading.audio` 填入这些路径；暂时没做某句音频就留空，页面会回退系统 TTS。

### 4. 更新例句 / 会话原声（`audio/text/`）

现有 645 段来自教材配套听力《大家的日语初级2（第二版听力练习）》的“例文”“会话”两轨，按句切分：

- 来源线索：GitHub `WUHAO19831214/esp32-minna-no-nihongo-2` 的 manifest（喜马拉雅专辑 67844970）。
- 切分流程（脚本未入库，需要重做时按此复现）：
  1. 下载 25 课「例文」「会話」共 50 轨；
  2. `faster-whisper small` 取词级时间戳 + `pykakasi` 转假名 + `SequenceMatcher` 与课文文本对齐；
  3. 边界吸附到静音段，逐句导出 48kbps 单声道 mp3；
  4. 命名 `{课}-{ex|dlg}-{两位序号}.mp3`，按序号写入该课 `examplesAudio` / `dialogueAudio`。
- 只改某几句文本时，优先核对是否与音频原话一致；文本与录音不符会导致听写和跟读对不上。

### 5. 发布检查清单

- [ ] 本地 `index.html`、`mobile.html` 打开无控制台报错
- [ ] 抽查修改的那一课：单词、例句、会话、短文页签显示正常，点句单播、连播、停止、自动滚动正常
- [ ] 音频路径都能返回 200（浏览器 Network 面板无 404）
- [ ] 手机版 `node --check` 不适用（脚本内联），以浏览器实际运行为准；纯 JS 文件可先 `node --check sw.js vocab.js content.js`
- [ ] 提交推送后，打开线上地址确认更新（Pages 有缓存，必要时强刷）
- [ ] 若增删了 `sw.js` 里的预缓存清单 `SHELL`（如新增图标/页面），把文件顶部 `VERSION` 加 1；只改页面内容或音频则无需改版本（网络优先会自动更新）
- [ ] 改了 `sw.js` 策略时，在浏览器 DevTools → Application → Service Workers 勾选 Offline 实测一次断网加载

---

## 已知问题 / 待办

- 短文仅收录第 30 课，其余 24 课显示“本课短文待收录”。
- 桌面版不保存上次课次与听写设置（刷新后回到第 26 课）；手机版会保存。
- 离线状态下，未播放过的音频没有缓存；`manifest` 的两种语言图标为同一张“詞”字图标，暂无深色模式图标。
- 桌面版与手机版的脚本仍是两份内联副本（逻辑同名重复），改交互要两端同步。
- 版权提示：`audio/text/` 的例句/会话原声与短文原文来自教材配套材料，仓库目前为公开状态；如需长期公开托管建议转为私有仓库或移除相关资源，仅保留自录/自有内容。
