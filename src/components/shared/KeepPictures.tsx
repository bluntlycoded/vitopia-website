"use client";
import { useEffect } from "react";
import { keepPictures } from "@/lib/keep-pictures";
/** No picture on the page can be saved from its menu, by a long press or by dragging it out (lib/keep-pictures). */
export function KeepPictures() { useEffect(() => keepPictures(document), []); return null; }
