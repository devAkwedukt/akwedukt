import { defineField, defineType } from "sanity";

export default defineType({
  name: "androidAppRelease",
  title: "Aktualizacja aplikacji Android",
  type: "document",
  fields: [
    defineField({
      name: "versionCode",
      title: "Kod wersji w Google Play",
      type: "number",
      description: "Wpisz kod dopiero po udostępnieniu wersji w Google Play (np. 8).",
      validation: (rule) => rule.required().integer().positive(),
    }),
    defineField({
      name: "versionName",
      title: "Numer wersji",
      type: "string",
      description: "Na przykład 1.0.6.",
      validation: (rule) => rule.required().regex(/^[0-9][0-9A-Za-z._-]{0,31}$/),
    }),
    defineField({
      name: "publishedOn",
      title: "Data udostępnienia w Google Play",
      type: "date",
      description: "Rzeczywista data publikacji, nie data utworzenia pliku AAB.",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "versionName", subtitle: "publishedOn" },
  },
});
