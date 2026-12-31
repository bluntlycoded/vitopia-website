import NextLink from "next/link";
import type { ComponentProps } from "react";
/** The site's own link. It asks for the next page when it is pressed, not for every page it could lead to: with the menus on each page, that alone was more than a quarter of all requests. */
export default function Link(props: ComponentProps<typeof NextLink>) { return <NextLink prefetch={false} {...props} />; }
