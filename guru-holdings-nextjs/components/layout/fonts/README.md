# 本地字体

保留 Fraunces、IBM Plex Sans 与 IBM Plex Mono。字体随代码发布，构建时不请求 Google Fonts。

原始来源固定在 sources.json 的 google/fonts 提交，包含原始和产物 SHA-256。原始字形集完整保留，使用 fontTools 压缩为 WOFF2；非字重可变轴固定为原默认值，对应原 next/font/google 未选择额外 axes 的配置。

各字体均按同目录保留的 SIL Open Font License 1.1 许可分发，保留版权声明。

字体源文件更新时需同步来源提交与哈希，并重跑断 Google 字体请求的生产构建和桌面/手机页面验证。
