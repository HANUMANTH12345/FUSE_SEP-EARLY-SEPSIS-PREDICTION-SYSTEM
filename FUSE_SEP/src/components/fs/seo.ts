export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} · FUSE-SEP` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · FUSE-SEP` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
