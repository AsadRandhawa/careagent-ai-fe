import * as React from "react";
import { cn } from "@/src/lib/utils";
import careagentIcon from "../assets/mark.svg";

export interface LogoProps {
  variant?: "full" | "white" | "mark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const Logo = ({ variant = "full", size = "md", className }: LogoProps) => {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;
  const textSize = size === "sm" ? "text-[17px]" : size === "lg" ? "text-[24px]" : "text-[20px]";
  const isWhite = variant === "white";

  const Mark = (
    <img
      src={careagentIcon}
      alt=""
      width={iconSize}
      height={iconSize}
      className={cn("flex-shrink-0 object-contain", isWhite && "brightness-0 invert")}
      aria-hidden="true"
    />
  );

  if (variant === "mark") {
    return <span className={cn("inline-flex items-center", className)}>{Mark}</span>;
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      {Mark}
      <span
        className={cn(
          "font-sans font-bold tracking-[-0.03em] leading-none",
          textSize,
          isWhite ? "text-white" : "text-text-primary"
        )}
      >
        Care<span className={isWhite ? "text-[#A9C5FF]" : "text-brand"}>Agent</span>
      </span>
    </span>
  );
};
