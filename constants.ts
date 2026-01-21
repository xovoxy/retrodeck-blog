import { Tape } from "./types";

export const INITIAL_TAPES: Tape[] = [
  {
    id: 'tape-1',
    title: "复古科技编年史",
    color: "#f59e0b",
    description: "模拟时代的怀旧情怀。",
    cover: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=500",
    items: [
      {
        id: 'a1',
        title: "模拟信号的复兴",
        author: "CyberJunkie",
        duration: "4 分钟",
        content: `
# 模拟信号的复兴

在一个由云存储和流媒体服务定义的时代，一个有趣的现象正在发生：实体媒介的回归。黑胶唱片的销量多年来一直在增长，但现在，连盒式磁带和CD也找到了新的受众。

## 触觉体验

将音乐握在手中有着无可否认的满足感。从封套中取出唱片，将其放在唱盘上，然后放下唱针的仪式，让我们以一种点击 Spotify 上的“播放”永远无法做到的方式与艺术联系在一起。

## 瞬息万变世界中的永恒

数字内容是短暂的。许可证过期，服务关闭，文件损坏。然而，实物是持久的。它是某一时刻的档案，不受公司许可协议突发奇想的影响。
        `
      },
      {
        id: 'a2',
        title: "磁带未来主义",
        author: "RetroGrade",
        duration: "3 分钟",
        content: `
# 磁带未来主义

这是 80 年代对未来的审美预测。厚实的按钮，琥珀色的单色屏幕，以及存储在磁带上的数据。

为什么我们喜欢它？因为它代表了一个充满希望、有形且易于理解的未来。与今天“黑盒”般的算法不同，磁带未来主义技术感觉是机械的且可修复的。
        `
      }
    ]
  },
  {
    id: 'tape-2',
    title: "开发日志：前端",
    color: "#06b6d4",
    description: "深入探讨 React 和现代 Web 开发。",
    cover: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&q=80&w=500",
    items: [
      {
        id: 'b1',
        title: "React 服务端组件",
        author: "DevStream",
        duration: "8 分钟",
        content: `
# 理解服务端组件

React 服务端组件 (RSC) 代表了我们构建 React 应用程序方式的范式转变。通过允许组件专门在服务器上渲染，我们可以减少发送到客户端的包大小。

## 问题

传统上，React 应用程序是客户端很重的。你会发送一个巨大的 JS 包，然后获取数据，然后渲染。这导致了瀑布流。

## 解决方案

使用 RSC，我们可以将“繁重的工作”转移到服务器上。仅用于数据格式化的依赖项永远不需要离开服务器。
        `
      },
      {
        id: 'b2',
        title: "Tailwind 与 CSS-in-JS",
        author: "StyleMaster",
        duration: "5 分钟",
        content: `
# 样式之战

实用工具类与样式化组件。这是一场古老的争论...好吧，也就是 2018 年的事。

Tailwind 提供速度和样式的共置。CSS-in-JS 提供基于属性的动态样式。但是随着新的 React 功能，零运行时 CSS 正在成为标准。
        `
      }
    ]
  },
  {
    id: 'tape-3',
    title: "午夜小说",
    color: "#d946ef",
    description: "适合深夜阅读的赛博朋克短篇故事。",
    cover: "https://images.unsplash.com/photo-1515630278258-407f66498911?auto=format&fit=crop&q=80&w=500",
    items: [
      {
        id: 'c1',
        title: "霓虹城市之夜",
        author: "NightWalker",
        duration: "3 分钟",
        content: `
# 霓虹城市之夜

雨水并没有把城市冲刷干净；它只是让污垢变得更滑。我竖起衣领抵御寒冷，面馆的霓虹灯招牌在上面闪烁，就像垂死的心跳。*滋滋。滋滋。*

“一位吗？”无人机问道。

“只要咖啡，”我咕哝道。“黑咖啡。像天空一样黑。”
        `
      },
      {
        id: 'c2',
        title: "数字幽灵",
        author: "SystemErr",
        duration: "6 分钟",
        content: `
# 数字幽灵

我昨天上传了我的意识。他们说过程并不痛苦。但他们没提到会有延迟。

我现在每一个想法都要缓冲 200 毫秒。我是机器里的幽灵，在局域网中游荡，寻找强 Wi-Fi 信号以感到完整。
        `
      }
    ]
  }
];