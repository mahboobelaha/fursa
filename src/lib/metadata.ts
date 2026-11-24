export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Fursa` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Fursa` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
