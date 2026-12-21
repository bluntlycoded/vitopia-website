"use client";
import { ShaderCanvas } from "@/components/effects/ShaderCanvas";
import type { SceneProps } from "@/components/effects/SceneSlot";
import { LIQUID } from "@/shaders/liquid";
export default function Scene({ quality, colors }: SceneProps) { return <ShaderCanvas fragment={LIQUID} quality={quality} colors={colors} />; }
