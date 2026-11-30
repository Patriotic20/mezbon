"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { localizeHref, useLocaleFromPath } from "@/lib/nav";

/** next/link that adds the current language to app paths: `/hosts` -> `/uz/hosts`. */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const locale = useLocaleFromPath();
  return <NextLink href={typeof href === "string" ? localizeHref(href, locale) : href} {...rest} />;
}
