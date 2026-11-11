"use client";
/**
 * Componentes animados da UORT TV.
 * Dentro de <StaticRender.Provider value> (miniaturas do painel), renderizam direto no estado final,
 * sem animação e sem depender de requestAnimationFrame.
 */
import { motion } from "motion/react";
import { createContext, forwardRef, useContext, type ComponentProps } from "react";

export const StaticRender = createContext(false);

function wrap<T extends "div" | "span" | "img" | "path">(tag: T) {
  const C = motion[tag] as unknown as React.ComponentType<Record<string, unknown>>;
  const W = forwardRef<unknown, Record<string, unknown>>(function MotionStaticAware(props, ref) {
    const isStatic = useContext(StaticRender);
    return <C ref={ref} {...props} {...(isStatic ? { initial: false, transition: { duration: 0 } } : null)} />;
  });
  return W as unknown as (typeof motion)[T];
}

export const M = {
  div: wrap("div"),
  span: wrap("span"),
  img: wrap("img"),
  path: wrap("path"),
};

export type MDivProps = ComponentProps<typeof motion.div>;
