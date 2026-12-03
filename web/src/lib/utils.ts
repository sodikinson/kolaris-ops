import { createCn } from "cn/config"

export const cn = createCn({
  extend: {
    theme: {
      text: ["page-title", "kpi", "card-title", "body", "small", "caption"],
      spacing: ["card", "page", "grid", "sidebar"],
      shadow: ["card", "pop", "nav-active"],
    },
  },
})
