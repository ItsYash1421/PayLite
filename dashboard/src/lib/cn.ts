import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hero", "title"],
      radius: ["control", "card", "pill"],
    },
  },
});

export function cn(...classes: Array<string | false | null | undefined>): string {
  return merge(classes);
}
