"use client";
import { ShaderCanvas } from "@/components/effects/ShaderCanvas";
import type { SceneProps } from "@/components/effects/SceneSlot";
import { FABRIC } from "@/shaders/fabric";
export default function Scene({ quality, colors }: SceneProps) { return <ShaderCanvas fragment={FABRIC} quality={quality} colors={colors} fixed />; }
