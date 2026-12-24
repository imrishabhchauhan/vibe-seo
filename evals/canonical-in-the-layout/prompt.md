---
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill]
---

This is `app/layout.tsx` of our live Next.js 16 site:

```tsx
export const metadata: Metadata = {
  metadataBase: new URL('https://www.halden-oak.example'),
  title: { default: 'Halden Oak', template: '%s | Halden Oak' },
  alternates: { canonical: '/' },
};
```

Write `app/workshop/page.tsx`: a short page about our workshop in Bergen, open Tuesday to Saturday from 9 to 17. Just give me the file.
