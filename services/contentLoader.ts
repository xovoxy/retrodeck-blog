import type { Tape, Article } from "../types";
import tapesConfig from "../content/tapes.json";

interface TapePostConfig {
  id: string;
  slug: string;
  file: string;
  title: string;
  author: string;
  duration: string;
  date?: string;
  cover?: string;
}

interface TapeConfig {
  id: string;
  title: string;
  color: string;
  description: string;
  cover?: string;
  posts: TapePostConfig[];
}

// 预加载所有 Markdown 内容（Vite 特性）
const markdownModules = import.meta.glob("../content/posts/**/*.md", {
  as: "raw",
  eager: true,
});

export function loadInitialTapesFromContent(): Tape[] {
  const configList = (tapesConfig as TapeConfig[]) || [];

  return configList.map<Tape>((tape) => {
    const items: Article[] = tape.posts.map((post) => {
      const key = `../content/posts/${post.file}`;
      const rawModule = markdownModules[key];
      const content = (rawModule as string | undefined) ?? "";

      return {
        id: post.id,
        title: post.title,
        author: post.author,
        duration: post.duration,
        date: post.date,
        content,
        cover: post.cover,
      };
    });

    return {
      id: tape.id,
      title: tape.title,
      color: tape.color,
      description: tape.description,
      cover: tape.cover,
      items,
    };
  });
}

